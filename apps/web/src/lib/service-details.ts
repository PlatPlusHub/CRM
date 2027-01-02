/*
 * G7: the typed service details a booking item carries (CRM migration 20261210100000_typed_service_details). One table
 * per kind; a detail is added live and removed by a stamped flag, never deleted or edited in place. The database guard
 * (app.guard_service_detail_change) decides every write: the item open, its service type carrying the kind, the
 * passenger on the item and CREATE_BOOKING_ITEM. This file only mirrors those bounds so a form can refuse early and the
 * page can show only the kinds that fit; it is shared by the server (parsers, reads, actions) and the client (forms).
 */

export const DETAIL_KINDS = ["flight", "hotel", "visa", "transfer", "insurance", "pilgrimage"] as const;
export type DetailKind = (typeof DETAIL_KINDS)[number];

export const DETAIL_TABLES = {
  flight: "booking_item_flight_segments",
  hotel: "booking_item_hotel_stays",
  visa: "booking_item_visa_applications",
  transfer: "booking_item_transfer_legs",
  insurance: "booking_item_insurance_policies",
  pilgrimage: "booking_item_pilgrimages",
} as const satisfies Record<DetailKind, string>;

/** The catalogs a detail chooses from, with the label group (messages Crm.<group>) of each. */
export const DETAIL_CATALOGS = {
  cabin_class: "cabinClass",
  board_basis: "boardBasis",
  visa_type: "visaType",
  transfer_vehicle_type: "transferVehicleType",
  pilgrimage_category: "pilgrimageCategory",
} as const;
export type DetailCatalog = keyof typeof DETAIL_CATALOGS;

export type DetailField =
  | { name: string; type: "text"; max: number; required?: boolean; pattern?: RegExp; upper?: boolean }
  | { name: string; type: "int"; max: number; required?: boolean }
  | { name: string; type: "date" | "datetime" | "country" | "passenger"; required?: boolean }
  | { name: string; type: "code"; catalog: DetailCatalog; required?: boolean };

type DetailSpec = {
  /** The service types whose items carry this kind, as the guard's v_fits lists them. */
  services: readonly string[];
  fields: readonly DetailField[];
  /** Ordered pairs (from, to) the table checks: `to` is not before `from`, or strictly after it when `strict`. */
  order?: readonly { from: string; to: string; strict?: boolean }[];
  /** Two fields the table requires to differ. */
  differ?: readonly [string, string];
};

const AIRPORT = /^[A-Z]{3}$/;
const PACKAGES = ["tour_package", "umrah", "hajj"] as const;

export const SERVICE_DETAILS: Record<DetailKind, DetailSpec> = {
  flight: {
    services: ["flight_ticket", ...PACKAGES],
    fields: [
      { name: "segment_number", type: "int", max: 99, required: true },
      { name: "airline_code", type: "text", max: 3, required: true, pattern: /^[A-Z0-9]{2,3}$/, upper: true },
      { name: "flight_number", type: "text", max: 5, required: true, pattern: /^[0-9]{1,4}[A-Z]?$/, upper: true },
      { name: "origin_airport_code", type: "text", max: 3, required: true, pattern: AIRPORT, upper: true },
      { name: "destination_airport_code", type: "text", max: 3, required: true, pattern: AIRPORT, upper: true },
      { name: "departs_at", type: "datetime", required: true },
      { name: "arrives_at", type: "datetime" },
      { name: "ticketing_deadline_at", type: "datetime" },
      { name: "cabin_class_code", type: "code", catalog: "cabin_class" },
      { name: "passenger_id", type: "passenger" },
      { name: "booking_reference", type: "text", max: 64 },
      { name: "ticket_number", type: "text", max: 14, pattern: /^[0-9]{3}-?[0-9]{10}$/ },
    ],
    order: [
      { from: "departs_at", to: "arrives_at" },
      { from: "ticketing_deadline_at", to: "departs_at" },
    ],
    differ: ["origin_airport_code", "destination_airport_code"],
  },
  hotel: {
    services: ["hotel", ...PACKAGES],
    fields: [
      { name: "hotel_name", type: "text", max: 200, required: true },
      { name: "city", type: "text", max: 120 },
      { name: "country_code", type: "country" },
      { name: "check_in_on", type: "date", required: true },
      { name: "check_out_on", type: "date", required: true },
      { name: "room_type", type: "text", max: 120 },
      { name: "room_count", type: "int", max: 99, required: true },
      { name: "board_basis_code", type: "code", catalog: "board_basis" },
      { name: "option_expires_at", type: "datetime" },
      { name: "free_cancellation_ends_at", type: "datetime" },
      { name: "confirmation_number", type: "text", max: 64 },
    ],
    order: [
      { from: "check_in_on", to: "check_out_on", strict: true },
      { from: "option_expires_at", to: "check_in_on" },
      { from: "free_cancellation_ends_at", to: "check_in_on" },
    ],
  },
  visa: {
    services: ["visa", ...PACKAGES],
    fields: [
      { name: "passenger_id", type: "passenger", required: true },
      { name: "destination_country_code", type: "country", required: true },
      { name: "visa_type_code", type: "code", catalog: "visa_type", required: true },
      { name: "application_reference", type: "text", max: 64 },
      { name: "submitted_on", type: "date" },
      { name: "visa_number", type: "text", max: 64 },
      { name: "barcode_or_sticker_reference", type: "text", max: 128 },
      { name: "issued_on", type: "date" },
      { name: "expires_on", type: "date" },
    ],
    order: [{ from: "issued_on", to: "expires_on" }],
  },
  transfer: {
    services: ["transport", ...PACKAGES],
    fields: [
      { name: "pickup_location", type: "text", max: 200, required: true },
      { name: "dropoff_location", type: "text", max: 200, required: true },
      { name: "pickup_at", type: "datetime", required: true },
      { name: "vehicle_type_code", type: "code", catalog: "transfer_vehicle_type" },
      { name: "passenger_count", type: "int", max: 999 },
    ],
  },
  insurance: {
    services: ["insurance", ...PACKAGES],
    fields: [
      { name: "insurer_name", type: "text", max: 200, required: true },
      { name: "policy_number", type: "text", max: 64 },
      { name: "cover_starts_on", type: "date", required: true },
      { name: "cover_ends_on", type: "date", required: true },
      { name: "passenger_id", type: "passenger" },
    ],
    order: [{ from: "cover_starts_on", to: "cover_ends_on" }],
  },
  pilgrimage: {
    services: ["umrah", "hajj"],
    fields: [
      { name: "program_category_code", type: "code", catalog: "pilgrimage_category", required: true },
      { name: "program_name", type: "text", max: 200 },
      { name: "permit_reference", type: "text", max: 64 },
      { name: "passenger_id", type: "passenger" },
    ],
  },
};

/** The detail kinds an item of this service type carries, in display order. */
export function detailKindsFor(serviceType: string): DetailKind[] {
  return DETAIL_KINDS.filter((kind) => SERVICE_DETAILS[kind].services.includes(serviceType));
}

export function isDetailKind(value: unknown): value is DetailKind {
  return typeof value === "string" && (DETAIL_KINDS as readonly string[]).includes(value);
}

/** One live detail as the page reads it: its id, its item, its kind and its column values. */
export type ServiceDetail = { id: string; itemId: string; kind: DetailKind; values: Record<string, string | number | null> };
