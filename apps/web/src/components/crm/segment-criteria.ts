import { getFormatter, getTranslations } from "next-intl/server";
import { codeLabel, money } from "@/components/crm/display";
import { getLabels } from "@/lib/company-names";
import { countryName } from "@/lib/countries";
import type { listSegments } from "@/lib/crm";
import { monthNames } from "@/lib/crm-params";

type Segment = Awaited<ReturnType<typeof listSegments>>[number];

/** A segment's rules in words, only those it has: a segment with none holds every customer. */
export async function segmentCriteria(locale: string, segment: Segment): Promise<[label: string, value: string][]> {
  const [t, crm, format] = await Promise.all([getTranslations({ locale, namespace: "Segments" }), getLabels(locale), getFormatter({ locale })]);
  const months = monthNames(locale);
  const any = (names: string[]) => format.list(names, { type: "disjunction" });
  const { tag_codes: tags, last_trip_min_days_ago: min, last_trip_max_days_ago: max, destination_country_code: country, season_months: season } = segment;
  const rules: [string, string][] = [];
  if (tags?.length) rules.push([t("tags"), any(tags.map((tag) => codeLabel(crm, "tag", tag) ?? tag))]);
  if (min !== null && max !== null) rules.push([t("lastTrip"), t("daysBetween", { min, max })]);
  else if (min !== null) rules.push([t("lastTrip"), t("daysAtLeast", { min })]);
  else if (max !== null) rules.push([t("lastTrip"), t("daysAtMost", { max })]);
  if (country) rules.push([t("country"), countryName(locale, country) ?? country]);
  if (season?.length) rules.push([t("months"), any(season.map((month) => months[month - 1].label))]);
  const spend = segment.min_spend === null ? null : money(format, Number(segment.min_spend), segment.spend_currency_code);
  if (spend) rules.push([t("spendRule"), spend]);
  return rules;
}
