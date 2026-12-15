"use client";

import { Languages, Moon, Plus, Search, Sun } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { NAMES } from "@/components/app/locale-switch";
import { sectionsFor } from "@/components/app/nav-links";
import { isDark } from "@/components/app/themes";
import { Button } from "@/components/ui/button";
import { defaultFilter } from "cmdk";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "@/components/ui/command";
import { usePathname, useRouter } from "@/i18n/navigation";

/** The customer search takes at most 80 characters (crm-params searchTerm); the menu sends no more. */
const MAX_QUERY = 80;

/**
 * The customer search option always shows once something is typed, since it searches that very text, but it ranks last:
 * a section or action the text names stays first, so Enter opens it. It also sits after them in the list, since cmdk
 * keeps a group that appears while typing where it was rendered.
 */
const SEARCH = "search-customers";
const filter = (value: string, search: string, keywords?: string[]) => (value === SEARCH ? Number.MIN_VALUE : defaultFilter(value, search, keywords));

const noSubscribe = () => () => {};
const isApple = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

/**
 * One keyboard entry to the whole app (Ctrl K, or Cmd K on Apple): go to any section the user's modules open, start a
 * new lead, customer, quotation, booking or supplier, upload a document, search every list the caller may see at once, and switch theme or language. It only moves between
 * pages the menus already offer; every page still checks the session and the database its permissions.
 */
export function CommandMenu({ modules }: { modules: readonly string[] }) {
  const t = useTranslations("Command");
  const nav = useTranslations("Nav");
  const crm = useTranslations("Crm");
  const shell = useTranslations("Shell");
  const locale = useLocale();
  const target = locale === "ar" ? "en" : "ar";
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const apple = useSyncExternalStore(noSubscribe, isApple, () => false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  // Focus returns where the menu was opened from: the header button, or what had focus when Ctrl K was pressed.
  const returnTo = useRef<HTMLElement | null>(null);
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
      <CommandDialog
        open={open}
        onOpenChange={(next) => (next ? setOpen(true) : close())}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (returnTo.current?.isConnected) returnTo.current.focus();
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
            {hasCrm ? (
              <CommandGroup heading={t("create")}>
                <CommandItem value={`new lead ${crm("newLead")}`} onSelect={() => run(() => router.push("/app/leads/new"))}>
                  <Plus aria-hidden />
                  {crm("newLead")}
                </CommandItem>
                <CommandItem value={`new customer ${crm("newCustomer")}`} onSelect={() => run(() => router.push("/app/customers/new"))}>
                  <Plus aria-hidden />
                  {crm("newCustomer")}
                </CommandItem>
                <CommandItem value={`new quotation ${crm("newQuotation")}`} onSelect={() => run(() => router.push("/app/quotations/new"))}>
                  <Plus aria-hidden />
                  {crm("newQuotation")}
                </CommandItem>
              </CommandGroup>
            ) : null}
            {hasBooking ? (
              <CommandGroup heading={t("createBooking")}>
                <CommandItem value={`new booking ${crm("newBooking")}`} onSelect={() => run(() => router.push("/app/bookings/new"))}>
                  <Plus aria-hidden />
                  {crm("newBooking")}
                </CommandItem>
                <CommandItem value={`new supplier ${crm("newSupplier")}`} onSelect={() => run(() => router.push("/app/suppliers/new"))}>
                  <Plus aria-hidden />
                  {crm("newSupplier")}
                </CommandItem>
              </CommandGroup>
            ) : null}
            {hasDocuments ? (
              <CommandGroup heading={t("createDocuments")}>
                <CommandItem value={`upload document ${crm("uploadDocument")}`} onSelect={() => run(() => router.push("/app/documents/new"))}>
                  <Plus aria-hidden />
                  {crm("uploadDocument")}
                </CommandItem>
              </CommandGroup>
            ) : null}
            {(hasCrm || hasBooking || hasDocuments) && term ? (
              <CommandGroup heading={t("search")}>
                <CommandItem value={SEARCH} onSelect={() => run(() => router.push(`/app/search?q=${encodeURIComponent(term)}`))}>
                  <Search aria-hidden />
                  <span className="truncate">{t("searchEverywhere", { q: term })}</span>
                </CommandItem>
              </CommandGroup>
            ) : null}
            {/* A border, not a separator: a listbox may hold only options and groups (axe aria-required-children). */}
            <CommandGroup heading={t("preferences")} className="border-t">
              <CommandItem value={`theme ${shell("theme")}`} onSelect={() => run(() => setTheme(isDark(resolvedTheme) ? "light" : "dark"))}>
                {isDark(resolvedTheme) ? <Sun aria-hidden /> : <Moon aria-hidden />}
                {shell("theme")}
              </CommandItem>
              <CommandItem
                value={`language ${NAMES[target]}`}
                onSelect={() => run(() => router.replace(`${pathname}${window.location.search}`, { locale: target }))}
              >
                <Languages aria-hidden />
                <span lang={target}>{NAMES[target]}</span>
                <CommandShortcut>{t("language")}</CommandShortcut>
              </CommandItem>
            </CommandGroup>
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
