import { CalendarX2, CircleAlert, CircleCheck, CircleHelp, type LucideIcon, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { BookingLight } from "@/lib/crm";
import type { Labels } from "./display";

const SLATE = "border-slate-600/20 bg-slate-500/10 text-slate-800 dark:text-slate-300";
const LIGHT: Record<string, [LucideIcon, string]> = {
  ready: [CircleCheck, "border-emerald-600/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"],
  to_do: [CircleAlert, "border-amber-600/25 bg-amber-500/10 text-amber-800 dark:text-amber-300"],
  urgent: [TriangleAlert, "border-destructive/25 bg-destructive/10 text-destructive"],
  no_date: [CalendarX2, SLATE],
  cannot_check: [CircleHelp, SLATE],
};

/** How far a booking is from ready to travel, in an icon and words, never colour alone. An ended booking has no light. */
export function ReadinessBadge({ b, light }: { b: Labels; light: BookingLight | undefined }) {
  const look = light?.state_code ? LIGHT[light.state_code] : undefined;
  if (!light || !look) return null;
  const [Icon, tone] = look;
  return (
    <Badge variant="outline" data-testid="readiness" data-state={light.state_code} className={tone}>
      <Icon aria-hidden />
      {b(`readiness.${light.state_code}`, { count: light.open_count })}
    </Badge>
  );
}
