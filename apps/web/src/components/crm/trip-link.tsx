"use client";

import { Copy, MessageCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { createTripLink, stopTripLinks } from "@/app/actions/crm";
import { WriteAlert } from "@/components/crm/write-forms";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useActionState } from "@/hooks/use-action-state";
import { useHydrated } from "@/hooks/use-hydrated";
import { TRIP_LINK_SLOT, tripAddress } from "@/lib/trip-code";

/** A saved WhatsApp text in one language: its link already carries the words, with a slot where the address goes. */
export type TripMessage = { language: string; label: string; href: string };

/**
 * Making and stopping a booking's trip links. The new address is on the page only until it is left: the database keeps
 * no copy, so a lost one is replaced by a new link. `working` says what is open now, whoever made it. A trip that is over
 * or called off gets no new link (`mayMake`), and what is still open can be stopped.
 */
export function TripLinkForm({ bookingId, mayMake, working, firstDay, lastDay, messages }: { bookingId: string; mayMake: boolean; working: string | null; firstDay: string; lastDay: string; messages: TripMessage[] }) {
  const t = useTranslations("Trip.staff");
  const c = useTranslations("Crm.write");
  const locale = useLocale();
  const hydrated = useHydrated();
  const [made, make, making] = useActionState(createTripLink, undefined);
  const [stopped, stop, stopping] = useActionState(stopTripLinks, undefined);
  // Once every link is stopped the address on the page opens nothing, so it goes too.
  const code = working ? made?.code : undefined;
  const busy = !hydrated || making || stopping;
  return (
    <div className="flex flex-col gap-4 surface p-4" data-testid="trip-link" data-print="hide">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status">{working ?? t("none")}</p>
        {working ? (
          <form action={stop}>
            <input type="hidden" name="bookingId" value={bookingId} />
            <Button type="submit" variant="destructive" size="sm" disabled={busy}>{stopping ? c("pending") : t("stop")}</Button>
          </form>
        ) : null}
      </div>
      <WriteAlert error={stopped?.error} />
      {code ? <NewAddress code={code} locale={locale} messages={messages} /> : null}
      {mayMake ? (
        <form action={make} aria-label={t("make")}>
          <input type="hidden" name="bookingId" value={bookingId} />
          <FieldGroup>
            <WriteAlert error={made?.error} />
            <Field>
              <FieldLabel htmlFor="trip-link-ends">{t("endsOn")}</FieldLabel>
              <Input id="trip-link-ends" name="endsOn" type="date" min={firstDay} max={lastDay} defaultValue={made?.values?.endsOn ?? ""} className="sm:w-56" aria-describedby="trip-link-ends-hint" />
              <FieldDescription id="trip-link-ends-hint">{t("endsOnHint")}</FieldDescription>
            </Field>
            <Button type="submit" variant={working ? "outline" : "default"} disabled={busy} className="w-fit">{making ? c("pending") : t("make")}</Button>
          </FieldGroup>
        </form>
      ) : null}
    </div>
  );
}

function NewAddress({ code, locale, messages }: { code: string; locale: string; messages: TripMessage[] }) {
  const t = useTranslations("Trip.staff");
  const [copied, setCopied] = useState<string | null>(null);
  const address = (language: string) => tripAddress(window.location.origin, language, code);
  const own = address(locale);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(own);
      setCopied(code);
    } catch {
      // The browser refused the clipboard: the address is selected, ready for the person's own copy.
      (document.getElementById("trip-link-address") as HTMLInputElement | null)?.select();
    }
  };
  return (
    <Field>
      <FieldLabel htmlFor="trip-link-address">{t("address")}</FieldLabel>
      <div className="flex flex-wrap gap-2">
        <Input id="trip-link-address" readOnly dir="ltr" value={own} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 basis-64" aria-describedby="trip-link-address-hint" />
        <Button type="button" variant="outline" onClick={copy}>
          <Copy aria-hidden />
          <span aria-live="polite">{copied === code ? t("copied") : t("copy")}</span>
        </Button>
        {messages.map((message) => (
          <a
            key={message.language}
            className={buttonVariants({ variant: "outline" })}
            href={message.href.replace(encodeURIComponent(TRIP_LINK_SLOT), encodeURIComponent(address(message.language)))}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle aria-hidden />
            {message.label}
          </a>
        ))}
      </div>
      <FieldDescription id="trip-link-address-hint">{t("once")}</FieldDescription>
    </Field>
  );
}
