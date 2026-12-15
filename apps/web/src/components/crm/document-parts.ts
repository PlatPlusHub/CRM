import { codeLabel, type Formatter, type Labels } from "@/components/crm/display";
import type { listDocuments } from "@/lib/crm";

type Links = Awaited<ReturnType<typeof listDocuments>>["rows"][number]["links"];

/** What the document is attached to, in words: the traveller, the booking, the booking's service, or the supplier. */
export function attachedTo(row: { links: Links }, crm: Labels) {
  const link = row.links[0];
  if (!link) return null;
  if (link.passenger) return link.passenger.full_name;
  if (link.booking) return `${link.booking.booking_reference} · ${link.booking.title}`;
  if (link.booking_item) {
    const service = codeLabel(crm, "serviceType", link.booking_item.service_type_code);
    return link.booking_item.booking ? `${link.booking_item.booking.booking_reference} · ${service}` : service;
  }
  return link.supplier?.name ?? null;
}

/** A file size in the reader's language: kilobytes, or megabytes from one megabyte up. */
export function fileSize(format: Formatter, bytes: number | null | undefined) {
  if (!bytes) return null;
  return bytes >= 1024 * 1024
    ? format.number(bytes / (1024 * 1024), { style: "unit", unit: "megabyte", maximumFractionDigits: 1 })
    : format.number(Math.max(1, Math.round(bytes / 1024)), { style: "unit", unit: "kilobyte" });
}
