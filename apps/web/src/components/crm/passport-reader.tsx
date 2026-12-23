"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Disclosure } from "@/components/app/disclosure";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useHydrated } from "@/hooks/use-hydrated";
import { readPassport, type PassportDetails } from "@/lib/passport";

/** Kinds every browser opens; naming them also makes an iPhone hand its own pictures over as JPEG. */
const PICTURES = "image/jpeg,image/png,image/webp";

/** Puts what was read in the form's own fields, and says whether every one of them got a value. */
function fill(form: HTMLFormElement, details: PassportDetails): boolean {
  const put = (name: string, value: string) => {
    const field = form.elements.namedItem(name);
    if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement)) return true;
    field.value = value;
    // A select without this choice (a country the company does not offer) ends with none chosen.
    if (field instanceof HTMLSelectElement && field.selectedIndex < 0) field.value = "";
    return field.value !== "";
  };
  put("passengerId", "");
  // Every field is replaced, also by nothing: what is left from another passport must not mix with this one.
  return Object.entries(details).map(([name, value]) => put(name, value)).every(Boolean);
}

/**
 * Fills the traveller's fields around it from a passport: from a picture, read on this device, or from its two
 * machine-readable lines, typed, pasted or sent by a scanner. Its own two fields have no name, so neither is sent with
 * the form. What does not check out fills nothing, and the person compares the rest with the passport before saving.
 */
export function PassportReader({ id }: { id: string }) {
  const t = useTranslations("Bookings.passportReader");
  const hydrated = useHydrated();
  const [status, setStatus] = useState<"reading" | "failed" | "read" | "partly">();
  const root = useRef<HTMLDivElement>(null);
  // The reading under way: a later one, or a form that was sent and emptied meanwhile, makes its result void.
  const turn = useRef(0);

  useEffect(() => {
    const form = root.current?.closest("form");
    const clear = () => {
      turn.current++;
      setStatus(undefined);
    };
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);

  const read = async (source: () => PassportDetails | null | Promise<PassportDetails | null>) => {
    const mine = ++turn.current;
    setStatus("reading");
    let details: PassportDetails | null = null;
    try {
      details = await source();
    } catch {
      // Not a picture this browser can open, or the reader did not load: the same to the person as unreadable.
    }
    const form = root.current?.closest("form");
    if (mine !== turn.current || !form) return;
    if (!details) setStatus("failed");
    else setStatus(fill(form, details) ? "read" : "partly");
  };

  const picture = `${id}-passport-picture`;
  const lines = `${id}-passport-lines`;
  return (
    <div ref={root}>
      <Disclosure title={t("title")} need="optional" remember="passport-reader" className="shadow-none">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={picture}>{t("picture")}</FieldLabel>
            <Input
              id={picture}
              type="file"
              accept={PICTURES}
              disabled={!hydrated}
              aria-describedby={`${picture}-hint`}
              className="cursor-pointer"
              onChange={({ currentTarget: { files } }) => {
                const file = files?.[0];
                if (file) void read(async () => (await import("@/lib/passport-picture")).readPassportPicture(file));
              }}
            />
            <FieldDescription id={`${picture}-hint`}>{t("pictureHint")}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor={lines}>{t("lines")}</FieldLabel>
            <Textarea
              id={lines}
              dir="ltr"
              rows={2}
              maxLength={200}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-describedby={`${lines}-hint`}
              className="font-mono"
            />
            <FieldDescription id={`${lines}-hint`}>{t("linesHint")}</FieldDescription>
          </Field>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!hydrated}
            className="w-fit"
            onClick={() => {
              const typed = root.current?.querySelector("textarea")?.value ?? "";
              void read(() => readPassport(typed));
            }}
          >
            {t("useLines")}
          </Button>
        </FieldGroup>
      </Disclosure>
      <p role="status" data-testid="passport-status" className="mt-2 text-sm empty:mt-0">
        {status ? t(status) : null}
      </p>
    </div>
  );
}
