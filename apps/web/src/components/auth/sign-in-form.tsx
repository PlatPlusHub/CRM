"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState } from "react";
import { useHydrated } from "@/hooks/use-hydrated";
import { signIn } from "@/app/actions/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function SignInForm() {
  const t = useTranslations("SignIn");
  const locale = useLocale();
  const [state, action, pending] = useActionState(signIn, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action}>
      <input type="hidden" name="locale" value={locale} />
      <FieldGroup>
        {state?.error ? (
          <Alert variant="destructive">
            <AlertDescription>{t("error")}</AlertDescription>
          </Alert>
        ) : null}
        <Field>
          <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
          <Input id="email" name="email" type="email" autoComplete="username" dir="ltr" required />
        </Field>
        <Field>
          <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
          <Input id="password" name="password" type="password" autoComplete="current-password" dir="ltr" required />
        </Field>
        <Button type="submit" disabled={!hydrated || pending}>
          {pending ? t("pending") : t("submit")}
        </Button>
      </FieldGroup>
    </form>
  );
}
