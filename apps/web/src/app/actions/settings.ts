"use server";

import { refresh } from "next/cache";
import type { SavedState, WriteState } from "@/app/actions/crm";
import { redirect } from "@/i18n/navigation";
import { localeOf } from "@/i18n/routing";
import { findLogoPath, getCompanySettings, getReminderChoices, getSegment, getTenantCurrency, listPriceCaps } from "@/lib/crm";
import { echo, parseCompanyDetailsForm, parseCompanySettingsForm, parseMinimumMarkup, parseOwnPhone, parsePriceCapForm, parsePriceCapId, parseReminderChoices, parseSegmentForm, parseSegmentId, writeError } from "@/lib/crm-forms";
import { getPermissionKeys, getStaff } from "@/lib/dal";
import { settle, writer } from "@/lib/writes";

/*
 * Settings writes of FE-4 (F3): the caller's own reminders, the company's documents and reminder days, and customer
 * segments. The database holds each rule (own row; MANAGE_TENANT_SETTINGS; MANAGE_MARKETING_CAMPAIGN).
 */

const page = (path: string, formData: FormData) => redirect({ href: path, locale: localeOf(formData) });

/** Which reminders the caller wants (set_my_reminder_preference): one call for each kind that changed. */
export async function saveReminders(_prev: SavedState, formData: FormData): Promise<SavedState> {
  const supabase = await writer();
  if (!supabase) return { error: "denied", values: {} };
  const wanted = parseReminderChoices(formData);
  const changed = (await getReminderChoices()).filter(({ kind, on }) => wanted.has(kind) !== on);
  const results = await Promise.all(changed.map(({ kind, on }) => supabase.rpc("set_my_reminder_preference", { p_kind: kind, p_is_enabled: !on })));
  const refused = results.find(({ error }) => error)?.error;
  if (refused) return { error: writeError(refused), values: {} };
  refresh();
  return { saved: true };
}

/** The caller's own phone (set_my_phone); their name and email stay with the administrator. */
export async function saveOwnPhone(_prev: SavedState, formData: FormData): Promise<SavedState> {
  const values = echo(formData, ["ownPhone"]);
  const parsed = parseOwnPhone(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { error } = await supabase.rpc("set_my_phone", { p_phone: parsed.value ?? "" });
  if (error) return { error: writeError(error), values };
  refresh();
  return { saved: true };
}

/** The company's name, legal name, phone and email (update_company_details, which also logs the change). */
export async function saveCompanyDetails(_prev: SavedState, formData: FormData): Promise<SavedState> {
  const values = echo(formData, ["companyName", "legalName", "companyPhone", "companyEmail"]);
  const parsed = parseCompanyDetailsForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { name, legalName, phone, email } = parsed.value;
  const { error } = await supabase.rpc("update_company_details", {
    p_name: name,
    p_legal_name: legalName ?? "",
    p_primary_phone: phone ?? "",
    p_primary_email: email ?? "",
  });
  if (error) return { error: writeError(error), values };
  refresh();
  return { saved: true };
}

/**
 * The company's logo, licence number and reminder days (set_tenant_settings writes them all). The form names a document,
 * never a storage path: the path is read here from that document's current image.
 */
export async function saveCompanySettings(_prev: SavedState, formData: FormData): Promise<SavedState> {
  const values = echo(formData, ["logo", "licenceNumber", "expiryDays", "paymentDays", "quotationDays"]);
  const parsed = parseCompanySettingsForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { logo, licenceNumber, expiryDays, paymentDays, quotationDays } = parsed.value;
  const path = logo === "current" ? (await getCompanySettings()).logoPath : logo ? await findLogoPath(logo) : null;
  if (logo && logo !== "current" && !path) return { error: "invalid", values };
  const { error } = await supabase.rpc("set_tenant_settings", {
    p_logo_path: path ?? "",
    p_licence_number: licenceNumber ?? "",
    p_expiry_lead_days: expiryDays,
    p_payment_lead_days: paymentDays,
    p_quotation_lead_days: quotationDays,
  });
  if (error) return { error: writeError(error), values };
  refresh();
  return { saved: true };
}

/** The lowest markup the company sells at without an approval (set_minimum_markup); empty takes the rule away. */
export async function saveMinimumMarkup(_prev: SavedState, formData: FormData): Promise<SavedState> {
  const values = echo(formData, ["markup"]);
  const parsed = parseMinimumMarkup(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { error } = await supabase.rpc("set_minimum_markup", parsed.value === null ? {} : { p_percent: parsed.value });
  if (error) return { error: writeError(error), values };
  refresh();
  return { saved: true };
}

/**
 * A new Hajj or Umrah price cap in the company's currency (RLS and its guard: MANAGE_TENANT_SETTINGS). The same cap sent
 * twice is a replay; a cap is never edited: the wrong one is switched off and the right one added.
 */
export async function addPriceCap(_prev: SavedState, formData: FormData): Promise<SavedState> {
  const values = echo(formData, ["service", "category", "season", "amount", "from", "to", "source"]);
  const parsed = parsePriceCapForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { service, category, season, amount, from, to, source } = parsed.value;
  const [staff, currency, caps] = await Promise.all([getStaff(), getTenantCurrency(), listPriceCaps()]);
  if (!staff) return { error: "denied", values };
  if (!currency) return { error: "noCurrency", values };
  const same = caps.some(
    (cap) =>
      cap.service_type_code === service &&
      cap.program_category_code === category &&
      cap.currency_code === currency &&
      cap.season_label === season &&
      cap.cap_amount === amount &&
      cap.valid_from === from &&
      cap.valid_to === to,
  );
  if (!same) {
    const { error } = await supabase.from("pilgrimage_price_caps").insert({
      tenant_id: staff.tenant_id,
      service_type_code: service,
      program_category_code: category,
      currency_code: currency,
      season_label: season,
      cap_amount: amount,
      source_reference: source,
      valid_from: from,
      valid_to: to,
    });
    if (error) return { error: writeError(error), values };
  }
  refresh();
  return { saved: true };
}

/** Switch a price cap off: quotations stop being checked against it. One already off is a replay. */
export async function endPriceCap(_prev: SavedState, formData: FormData): Promise<SavedState> {
  const capId = parsePriceCapId(formData);
  if (!capId) return { error: "invalid", values: {} };
  const supabase = await writer();
  if (!supabase || !(await getPermissionKeys()).has("MANAGE_TENANT_SETTINGS")) return { error: "denied", values: {} };
  const { error } = await supabase.from("pilgrimage_price_caps").update({ is_active: false }).eq("id", capId);
  if (error) return { error: writeError(error), values: {} };
  if ((await listPriceCaps()).some((cap) => cap.id === capId)) return { error: "denied", values: {} };
  refresh();
  return { saved: true };
}

/**
 * A new segment or one's rules changed (save_customer_segment, MANAGE_MARKETING_CAMPAIGN). The least spend is in the
 * segment's own currency, or the company's for a new one; the browser never names it.
 */
export async function saveSegment(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const list = (name: string) => formData.getAll(name).filter((v) => typeof v === "string").join(",").slice(0, 2000);
  const values = { ...echo(formData, ["name", "lastTripMin", "lastTripMax", "country", "minSpend"]), tag: list("tag"), month: list("month") };
  const parsed = parseSegmentForm(formData);
  if (!parsed.ok) return { error: "invalid", values };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values };
  const { segmentId, name, tags, lastTripMin, lastTripMax, country, months, minSpend } = parsed.value;
  const [now, keys] = await Promise.all([segmentId ? getSegment(segmentId) : null, getPermissionKeys()]);
  if (segmentId && !now) return { error: "denied", values };
  // Money needs its own key: without it nobody sets the spend rule, and saving must not drop it in silence.
  if ((minSpend !== null || now?.min_spend != null) && !keys.has("VIEW_FINANCIAL_DOCUMENTS")) return { error: "denied", values };
  const currency = minSpend === null ? null : (now?.spend_currency_code ?? (await getTenantCurrency()));
  if (minSpend !== null && !currency) return { error: "noCurrency", values };
  const { data, error } = await supabase.rpc("save_customer_segment", {
    p_segment_id: segmentId as string,
    p_name: name,
    p_tag_codes: tags,
    p_last_trip_min_days: lastTripMin ?? undefined,
    p_last_trip_max_days: lastTripMax ?? undefined,
    p_destination_country_code: country ?? undefined,
    p_season_months: months,
    p_min_spend: minSpend ?? undefined,
    p_spend_currency_code: currency ?? undefined,
  });
  if (error) return { error: writeError(error), values };
  return page(`/app/segments/${data}`, formData);
}

/** Take a segment off the list (archive_customer_segment). One already archived is a replay. */
export async function archiveSegment(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const segmentId = parseSegmentId(formData);
  if (!segmentId) return { error: "invalid", values: {} };
  const supabase = await writer();
  if (!supabase) return { error: "denied", values: {} };
  const { error } = await supabase.rpc("archive_customer_segment", { p_segment_id: segmentId });
  if (error) {
    const refused = await settle(getSegment(segmentId), error, (now) => now.is_archived, () => true);
    if (refused) return { error: refused, values: {} };
  }
  return page("/app/segments", formData);
}
