import { Building2, Search } from "lucide-react";
import Form from "next/form";
import { getTranslations } from "next-intl/server";
import { Surface } from "@/components/app/page";
import { Empty, Ltr } from "@/components/crm/display";
import { PickerSearch } from "@/components/crm/picker-search";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { getPathname, Link } from "@/i18n/navigation";
import { listCustomers } from "@/lib/crm";

/**
 * The first step of a new record opened from the menu: search the customers the caller may see and pick one, which
 * reopens the same page with `?customer=<id>`. Quotations, bookings and the service desk share it; `testid` names the
 * rows for the end-to-end tests of each. `keep` carries the page's own address values (a logged call's `source`) through
 * the search and into the picked customer's link. The search narrows as the caller types (G22: a phone's digits).
 */
export async function CustomerPicker({
  locale,
  pathname,
  term,
  label,
  empty,
  testid,
  extra,
  keep = {},
}: {
  locale: string;
  pathname: string;
  term: string;
  label: string;
  empty: string;
  testid: string;
  extra?: React.ReactNode;
  keep?: Record<string, string>;
}) {
  const address = (more: Record<string, string>) => {
    const query = new URLSearchParams({ ...keep, ...more }).toString();
    return query ? `${pathname}?${query}` : pathname;
  };
  const [{ rows }, crm] = await Promise.all([listCustomers({ q: term, page: 1 }), getTranslations({ locale, namespace: "Crm" })]);
  return (
    <>
      <Form action={getPathname({ href: pathname, locale })} role="search" aria-label={label} replace className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="q">{label}</Label>
          {Object.entries(keep).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <PickerSearch id="q" name="q" type="search" defaultValue={term} placeholder={crm("searchPlaceholder")} maxLength={80} autoComplete="off" />
        </div>
        <div className="flex gap-2">
          <Button type="submit">
            <Search aria-hidden />
            {crm("searchSubmit")}
          </Button>
          {term ? (
            <Button asChild variant="ghost">
              <Link href={address({})}>{crm("clear")}</Link>
            </Button>
          ) : null}
        </div>
      </Form>
      {rows.length ? (
        <Surface className="overflow-hidden">
          <ul className="divide-y">
            {rows.map((c) => (
              <li
                key={c.id}
                data-testid={testid}
                className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-muted/60 has-[a:focus-visible]:bg-muted/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring/50 has-[a:focus-visible]:ring-inset"
              >
                <Link href={address({ customer: c.id })} className="font-medium outline-none after:absolute after:inset-0 hover:underline hover:underline-offset-4">
                  {c.full_name}
                </Link>
                {c.primary_phone ? (
                  <span className="text-xs text-muted-foreground">
                    <Ltr>{c.primary_phone}</Ltr>
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </Surface>
      ) : (
        <Empty icon={Building2} action={extra}>
          {empty}
        </Empty>
      )}
      {rows.length && extra ? <div className="flex justify-center">{extra}</div> : null}
    </>
  );
}
