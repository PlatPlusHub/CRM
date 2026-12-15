"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState } from "react";
import { useHydrated } from "@/hooks/use-hydrated";
import { beginEnrollment, confirmEnrollment, type FormState, verifyChallenge } from "@/app/actions/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type Next = { next?: "set-password" };

function CodeForm({ action, submit, factorId, next }: { action: (p: FormState, f: FormData) => Promise<FormState>; submit: string; factorId?: string } & Next) {
  const t = useTranslations("Mfa");
  const locale = useLocale();
  const [state, formAction, pending] = useActionState(action, undefined);
  const hydrated = useHydrated();
  return (
    <form action={formAction}>
      <input type="hidden" name="locale" value={locale} />
      {factorId ? <input type="hidden" name="factorId" value={factorId} /> : null}
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <FieldGroup>
        {state?.error ? (
          <Alert variant="destructive">
            <AlertDescription>{state.error === "code" ? t("errorCode") : t("errorFailed")}</AlertDescription>
          </Alert>
        ) : null}
        <Field>
          <FieldLabel htmlFor="code">{t("code")}</FieldLabel>
          <Input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            dir="ltr"
            className="font-mono tracking-[0.4em]"
            required
            autoFocus
          />
        </Field>
        <Button type="submit" disabled={!hydrated || pending}>
          {pending ? t("pending") : submit}
        </Button>
      </FieldGroup>
    </form>
  );
}

export function ChallengeForm({ next }: Next) {
  const t = useTranslations("Mfa");
  return <CodeForm action={verifyChallenge} submit={t("verify")} next={next} />;
}

export function EnrollForm({ next }: Next) {
  const t = useTranslations("Mfa");
  const [enrollment, start, starting] = useActionState(beginEnrollment, undefined);
  const hydrated = useHydrated();
  if (!enrollment || "error" in enrollment) {
    return (
      <form action={start}>
        <FieldGroup>
          {enrollment?.error ? (
            <Alert variant="destructive">
              <AlertDescription>{t("errorFailed")}</AlertDescription>
            </Alert>
          ) : null}
          <Button type="submit" disabled={!hydrated || starting}>
            {starting ? t("starting") : t("start")}
          </Button>
        </FieldGroup>
      </form>
    );
  }
  return (
    <FieldGroup>
      {/* GoTrue returns the QR code as an SVG data URI; next/image adds nothing for an inline SVG. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={enrollment.qrCode} alt={t("qrAlt")} width={180} height={180} className="mx-auto rounded-md bg-white p-2" />
      <Field>
        <FieldLabel htmlFor="secret">{t("secret")}</FieldLabel>
        <Input id="secret" readOnly value={enrollment.secret} dir="ltr" className="font-mono text-xs" data-testid="totp-secret" />
        <FieldDescription>{t("enrollDescription")}</FieldDescription>
      </Field>
      <CodeForm action={confirmEnrollment} submit={t("confirm")} factorId={enrollment.factorId} next={next} />
    </FieldGroup>
  );
}
