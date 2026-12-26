"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState } from "react";
import { useHydrated } from "@/hooks/use-hydrated";
import { confirmRecovery, setPassword } from "@/app/actions/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { EmailLink } from "@/lib/mfa";

/** One button that spends the email link's token; the token travels in the form body, never in a later URL. */
export function ConfirmRecoveryForm({ tokenHash, type }: { tokenHash: string; type: EmailLink }) {
  const t = useTranslations("Recovery");
  const locale = useLocale();
  const hydrated = useHydrated();
  return (
    <form action={confirmRecovery}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="tokenHash" value={tokenHash} />
      <input type="hidden" name="type" value={type} />
      <Button type="submit" className="w-full" disabled={!hydrated}>
        {t("continue")}
      </Button>
    </form>
  );
}

export function SetPasswordForm({ minLength }: { minLength: number }) {
  const t = useTranslations("Recovery");
  const locale = useLocale();
  const [state, action, pending] = useActionState(setPassword, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action}>
      <input type="hidden" name="locale" value={locale} />
      <FieldGroup>
        {state?.error ? (
          <Alert variant="destructive">
            <AlertDescription>{t(`error.${state.error}`, { min: minLength })}</AlertDescription>
          </Alert>
        ) : null}
        <Field>
          <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
          <Input id="password" name="password" type="password" autoComplete="new-password" minLength={minLength} dir="ltr" required autoFocus />
          <FieldDescription>{t("hint", { min: minLength })}</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="confirm">{t("confirm")}</FieldLabel>
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={minLength} dir="ltr" required />
        </Field>
        <Button type="submit" disabled={!hydrated || pending}>
          {pending ? t("pending") : t("submit")}
        </Button>
      </FieldGroup>
    </form>
  );
}
