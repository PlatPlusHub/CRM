"use client";

import { useTranslations } from "next-intl";
import { saveListValue } from "@/app/actions/admin";
import { Check, WriteAlert } from "@/components/crm/write-forms";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useActionState } from "@/hooks/use-action-state";
import { useHydrated } from "@/hooks/use-hydrated";
import type { CompanyList } from "@/lib/labels";

/** `name` is what the page shows; `label` is what the database holds; `original` is the built-in name, when renamed. */
export type Choice = { code: string; name: string; label: string; original: string | null; renamedFrom: string | null; sortOrder: number; isActive: boolean };

/** One choice of a list, or with no `choice` a new one: its name, its place and whether it is offered. */
export function ListValueForm({ list, choice, nextPosition }: { list: CompanyList; choice?: Choice; nextPosition?: number }) {
  const t = useTranslations("Lists");
  const c = useTranslations("Crm.write");
  const [state, action, pending] = useActionState(saveListValue, undefined);
  const hydrated = useHydrated();
  const refused = state?.error ? state : undefined;
  const id = choice ? `choice-${choice.code}` : "choice-new";
  const hint = choice?.renamedFrom ? t("original", { name: choice.renamedFrom }) : choice && !choice.original ? t("own") : null;
  return (
    <form action={action} aria-label={choice ? t("edit", { name: choice.name }) : t("new")} data-choice={choice?.code} className="flex flex-col gap-3 p-4">
      <input type="hidden" name="list" value={list} />
      {choice ? (
        <>
          <input type="hidden" name="code" value={choice.code} />
          <input type="hidden" name="shown" value={choice.name} />
          <input type="hidden" name="label" value={choice.label} />
          <input type="hidden" name="original" value={choice.original ?? ""} />
        </>
      ) : null}
      <WriteAlert error={refused?.error} message={refused?.error === "duplicate" ? t("duplicate") : undefined} />
      <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_7rem_auto_auto]">
        <Field>
          <FieldLabel htmlFor={`${id}-name`}>{t("name")}</FieldLabel>
          <Input id={`${id}-name`} name="name" required={!choice?.original} maxLength={80} defaultValue={refused?.values.name ?? choice?.name} aria-describedby={hint ? `${id}-hint` : undefined} />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-position`}>{t("position")}</FieldLabel>
          <Input id={`${id}-position`} name="sortOrder" type="number" inputMode="numeric" min={0} max={10000} required defaultValue={refused?.values.sortOrder ?? choice?.sortOrder ?? nextPosition} />
        </Field>
        <div className="flex min-h-9 items-center">
          <Check id={`${id}-offered`} name="isActive" label={t("offered")} defaultChecked={refused ? refused.values.isActive === "on" : (choice?.isActive ?? true)} />
        </div>
        <Button type="submit" variant={choice ? "outline" : "default"} disabled={!hydrated || pending}>
          {pending ? c("pending") : choice ? t("save") : t("add")}
        </Button>
      </div>
      {hint ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {state?.saved && !pending ? t(choice ? "saved" : "added") : null}
      </p>
    </form>
  );
}
