import { BedDouble, Bus, Landmark, type LucideIcon, Map as MapIcon, Plane, ShieldCheck, Stamp } from "lucide-react";

/** Item states that take no more work: the service is cancelled, or the traveller did not come. */
export const CLOSED_ITEM = new Set(["cancelled", "no_show"]);

/** A booking's services, grouped by type in the order a travel desk works them: flights, hotels, visas, transport, then the rest. */
const SERVICE_ORDER = ["flight_ticket", "hotel", "visa", "transport", "umrah", "hajj", "tour_package", "insurance", "custom_service"];
export const SERVICE_ICON: Record<string, LucideIcon> = {
  flight_ticket: Plane,
  hotel: BedDouble,
  visa: Stamp,
  transport: Bus,
  umrah: Landmark,
  hajj: Landmark,
  tour_package: MapIcon,
  insurance: ShieldCheck,
};
export function byService<T extends { service_type_code: string }>(items: readonly T[]) {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(item.service_type_code, [...(groups.get(item.service_type_code) ?? []), item]);
  const rank = (code: string) => (SERVICE_ORDER.includes(code) ? SERVICE_ORDER.indexOf(code) : SERVICE_ORDER.length);
  return [...groups].sort(([x], [y]) => rank(x) - rank(y) || x.localeCompare(y));
}
