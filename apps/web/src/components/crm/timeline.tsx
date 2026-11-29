import type { TimelineEvent } from "@/lib/crm";
import { codeLabel, Empty, type Formatter, type Labels, When } from "./display";

/** The append-only event history, newest first, exactly as the timeline functions return it under RLS. */
export function Timeline({ t, format, events, actors }: { t: Labels; format: Formatter; events: TimelineEvent[]; actors: Map<string, string> }) {
  if (events.length === 0) return <Empty>{t("noEvents")}</Empty>;
  return (
    <ol className="flex flex-col rounded-lg border bg-background">
      {events.map((e) => {
        const actor = e.actor_user_id ? actors.get(e.actor_user_id) : undefined;
        const from = codeLabel(t, "leadStatus", e.previous_state);
        const to = codeLabel(t, "leadStatus", e.new_state);
        return (
          <li
            key={e.seq}
            data-testid="timeline-event"
            data-event={e.event_type_code}
            className="flex flex-col gap-0.5 border-b px-4 py-3 text-sm last:border-b-0"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="font-medium">{codeLabel(t, "event", e.event_type_code)}</span>
              <span className="text-xs text-muted-foreground">
                <When value={e.occurred_at} format={format} />
              </span>
            </div>
            {from && to && from !== to ? <span>{t("transition", { from, to })}</span> : null}
            {e.reason ? <span className="text-muted-foreground">{codeLabel(t, "closureReason", e.reason)}</span> : null}
            <span className="text-xs text-muted-foreground">{actor ? t("by", { name: actor }) : t("system")}</span>
          </li>
        );
      })}
    </ol>
  );
}
