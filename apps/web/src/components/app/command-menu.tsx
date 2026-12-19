"use client";

import { CircleHelp, Languages, Moon, Plus, Search, Sun } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Help } from "@/components/app/help";
import { NAMES } from "@/components/app/locale-switch";
import { sectionsFor } from "@/components/app/sections";
import { isDark } from "@/components/app/themes";
import { Button } from "@/components/ui/button";
import { defaultFilter } from "cmdk";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "@/components/ui/command";
import { useHydrated } from "@/hooks/use-hydrated";
import { getPathname, usePathname, useRouter } from "@/i18n/navigation";

/** What the menu can start, by heading, each offered to a holder of its key; `words` finds it in English too. */
const CREATE = [
  [
    "create",
    [
      { label: "newLead", words: "new lead", href: "/app/leads/new", needs: "CREATE_LEAD" },
      { label: "newCustomer", words: "new customer", href: "/app/customers/new", needs: "CREATE_CUSTOMER" },
      { label: "newQuotation", words: "new quotation", href: "/app/quotations/new", needs: "CREATE_QUOTATION" },
    ],
  ],
  [
    "createBooking",
    [
      { label: "newBooking", words: "new booking", href: "/app/bookings/new", needs: "CREATE_BOOKING" },
      { label: "newSupplier", words: "new supplier", href: "/app/suppliers/new", needs: "ASSIGN_SUPPLIER" },
    ],
  ],
  ["createDocuments", [{ label: "uploadDocument", words: "upload document", href: "/app/documents/new", needs: "UPLOAD_DOCUMENT" }]],
] as const;

/** The customer search takes at most 80 characters (crm-params searchTerm); the menu sends no more. */
const MAX_QUERY = 80;

/**
 * The customer search option always shows once something is typed, since it searches that very text, but it ranks last:
 * a section or action the text names stays first, so Enter opens it. It also sits after them in the list, since cmdk
 * keeps a group that appears while typing where it was rendered.
 */
const SEARCH = "search-customers";
const filter = (value: string, search: string, keywords?: string[]) => (value === SEARCH ? Number.MIN_VALUE : defaultFilter(value, search, keywords));

const isApple = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

/**
 * One keyboard entry to the whole app (Ctrl K, or Cmd K on Apple): go to any section the user's modules open, start a
 * record, search every list the caller may see at once, open the guide, and switch the lighting or language. It only moves
 * between pages the menus already offer; every page still checks the session and the database its permissions. The Help
 * button beside it is drawn here, since both open the same guide.
 */
export function CommandMenu({ modules, keys }: { modules: readonly string[]; keys: readonly string[] }) {
  const t = useTranslations("Command");
  const nav = useTranslations("Nav");
  const crm = useTranslations("Crm");
  const look = useTranslations("Appearance");
  const help = useTranslations("Help");
  const locale = useLocale();
  const target = locale === "ar" ? "en" : "ar";
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const apple = useHydrated() && isApple();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [helping, setHelping] = useState(false);
  // Focus returns where the menu was opened from: the header button, or what had focus when Ctrl K was pressed.
  const returnTo = useRef<HTMLElement | null>(null);
  // Help is a dialog too, and two open at once fight over focus: it opens once this one has closed.
  const helpNext = useRef(false);
  const hasCrm = modules.includes("CRM");
  const hasBooking = modules.includes("Booking");
  const hasDocuments = modules.includes("Documents");
  const term = query.trim().slice(0, MAX_QUERY);

  const show = (from: Element | null) => {
    returnTo.current = from instanceof HTMLElement ? from : null;
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    setQuery("");
  };

  const toggle = useEffectEvent(() => (open ? close() : show(document.activeElement)));
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey) {
        event.preventDefault();
        toggle();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const run = (action: () => void) => {
    close();
    action();
  };

  return (
    <>
      <Trigger label={t("open")} apple={apple} onClick={(event) => show(event.currentTarget)} />
      <Help modules={modules} open={helping} onOpenChange={setHelping} />
      <CommandDialog
        open={open}
        onOpenChange={(next) => (next ? setOpen(true) : close())}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (returnTo.current?.isConnected) returnTo.current.focus();
          if (helpNext.current) setHelping(true);
          helpNext.current = false;
        }}
        title={t("title")}
        description={t("description")}
      >
        <Command filter={filter}>
          <CommandInput value={query} onValueChange={setQuery} placeholder={t("placeholder")} maxLength={MAX_QUERY} />
          <CommandList>
            <CommandEmpty>{t("empty")}</CommandEmpty>
            <CommandGroup heading={t("go")}>
              {sectionsFor(modules).map((item) => (
                <CommandItem key={item.href} value={`${item.href} ${nav(item.key)}`} onSelect={() => run(() => router.push(item.href))}>
                  <item.icon aria-hidden />
                  {nav(item.key)}
                </CommandItem>
              ))}
            </CommandGroup>
            {CREATE.map(([heading, items]) => {
              const offered = items.filter((i) => keys.includes(i.needs));
              return offered.length ? (
                <CommandGroup key={heading} heading={t(heading)}>
                  {offered.map((i) => (
                    <CommandItem key={i.href} value={`${i.words} ${crm(i.label)}`} onSelect={() => run(() => router.push(i.href))}>
                      <Plus aria-hidden />
                      {crm(i.label)}
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : null;
            })}
            {/* A border, not a separator: a listbox may hold only options and groups (axe aria-required-children). */}
            <CommandGroup heading={t("preferences")} className="border-t">
              <CommandItem value={`help ${help("title")}`} onSelect={() => run(() => void (helpNext.current = true))}>
                <CircleHelp aria-hidden />
                {help("title")}
              </CommandItem>
              <CommandItem value={`theme ${look("switch")}`} onSelect={() => run(() => setTheme(isDark(resolvedTheme) ? "light" : "dark"))}>
                {isDark(resolvedTheme) ? <Sun aria-hidden /> : <Moon aria-hidden />}
                {look("switch")}
              </CommandItem>
              <CommandItem
                value={`language ${NAMES[target]}`}
                // A full page load on purpose: only a page the browser opens is remembered as the choice (proxy.ts).
                // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                onSelect={() => run(() => window.location.assign(`${getPathname({ href: pathname, locale: target })}${window.location.search}`))}
              >
                <Languages aria-hidden />
                <span lang={target}>{NAMES[target]}</span>
                <CommandShortcut>{t("language")}</CommandShortcut>
              </CommandItem>
            </CommandGroup>
            {(hasCrm || hasBooking || hasDocuments) && term ? (
              <CommandGroup heading={t("search")}>
                <CommandItem value={SEARCH} onSelect={() => run(() => router.push(`/app/search?q=${encodeURIComponent(term)}`))}>
                  <Search aria-hidden />
                  <span className="truncate">{t("searchEverywhere", { q: term })}</span>
                </CommandItem>
              </CommandGroup>
            ) : null}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}

/** The header button: a search field look with its shortcut on wide screens, a search icon on phones. */
function Trigger({ label, apple, onClick }: { label: string; apple: boolean; onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void }) {
  const live = onClick !== undefined;
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onClick}
      disabled={!live}
      aria-hidden={live ? undefined : true}
      aria-haspopup={live ? "dialog" : undefined}
      aria-keyshortcuts={live ? "Control+K Meta+K" : undefined}
      data-testid={live ? "command-open" : undefined}
      className="text-muted-foreground md:w-56 md:justify-start"
    >
      <Search aria-hidden />
      {/* The name is the label itself, read on phones too, so it always matches what is shown (WCAG 2.5.3). */}
      <span className="sr-only md:not-sr-only md:truncate">{label}</span>
      <kbd aria-hidden className="ms-auto hidden rounded border bg-muted px-1.5 font-sans text-[11px] font-medium md:inline" dir="ltr">
        {apple ? "⌘K" : "Ctrl K"}
      </kbd>
    </Button>
  );
}

/** The inert button shown while the user's modules load: the page and its address are only known at request time. */
export function CommandMenuFallback() {
  return <Trigger label={useTranslations("Command")("open")} apple={false} />;
}
