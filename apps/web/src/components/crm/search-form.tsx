import { Download, Search } from "lucide-react";
import Form from "next/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getPathname, Link } from "@/i18n/navigation";
import { compactQuery, SORTS, type SortedList, type SortOf, sortQuery } from "@/lib/crm-params";
import type { Labels } from "./display";
import { FilterLinks } from "./filter-links";

type Query = Record<string, string | undefined>;

/**
 * A list's search as a plain GET form: the term lands in the address bar as `q`, so a search is a shareable URL that
 * works before hydration. `keep` carries the list's other choices (filters and order, never the page) through a search
 * and through clearing it.
 */
export function SearchForm({
  locale,
  pathname,
  q,
  keep = {},
  label,
  placeholder,
  submit,
  clear,
  exportLabel,
}: {
  locale: string;
  pathname: string;
  q: string;
  keep?: Query;
  label: string;
  placeholder: string;
  submit: string;
  clear: string;
  /** Names the CSV link of a list `app/export/[list]` serves; the file holds every row this search and these filters find. */
  exportLabel?: string;
}) {
  const kept = compactQuery(keep);
  return (
    <Form action={getPathname({ href: pathname, locale })} role="search" aria-label={label} className="flex flex-col gap-2 sm:flex-row sm:items-end">
      {Object.entries(kept).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <div className="flex flex-1 flex-col gap-1.5">
        <Label htmlFor="q">{label}</Label>
        <Input id="q" name="q" type="search" defaultValue={q} placeholder={placeholder} maxLength={80} autoComplete="off" />
      </div>
      <div className="flex gap-2">
        <Button type="submit">
          <Search aria-hidden />
          {submit}
        </Button>
        {q ? (
          <Button asChild variant="ghost">
            <Link href={{ pathname, query: kept }}>{clear}</Link>
          </Button>
        ) : null}
        {exportLabel ? (
          <Button asChild variant="outline">
            <a href={getPathname({ href: { pathname: pathname.replace("/app/", "/app/export/"), query: compactQuery({ ...kept, q: q || undefined }) }, locale })} data-testid="export-csv">
              <Download aria-hidden />
              {exportLabel}
            </a>
          </Button>
        ) : null}
      </div>
    </Form>
  );
}

/** The orders a list offers, as chips that keep its filters and search; the default order is left out of the URL. */
export function SortLinks<L extends SortedList>({ t, list, pathname, sort, query }: { t: Labels; list: L; pathname: string; sort: SortOf<L>; query: Query }) {
  const sorts: readonly SortOf<L>[] = SORTS[list];
  return (
    <FilterLinks
      label={t("sortBy")}
      pathname={pathname}
      look="chips"
      options={sorts.map((s) => ({ key: s, label: t(`sort.${s}`), query: { ...query, sort: sortQuery(list, s) }, current: s === sort }))}
    />
  );
}
