"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { type ImportRow, type ImportStatus, importRecords } from "@/app/actions/import";
import { Surface } from "@/components/app/page";
import { codeLabel } from "@/components/crm/display";
import { useLabels } from "@/components/crm/labels";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useHydrated } from "@/hooks/use-hydrated";
import { Link } from "@/i18n/navigation";
import { CSV_MAX_ROWS, type ImportEntity } from "@/lib/csv";
import type { LeadFormOptions } from "./write-forms";

const STATUSES: ImportStatus[] = ["saved", "duplicate", "repeat", "invalid", "denied", "conflict", "failed"];

/**
 * The file of one import and, for leads, the placement and source every row takes. The result lists each row by its
 * line in the file, so a refused row can be corrected there and the file sent again: rows already saved come back as
 * saved (leads, by their key) or as duplicates (customers and suppliers), never as second records.
 */
export function ImportForm({ entity, lead }: { entity: ImportEntity; lead: Pick<LeadFormOptions, "places" | "defaultPlace" | "leadSources"> | null }) {
  const t = useTranslations("Import");
  const crm = useLabels();
  const [state, action, pending] = useActionState(importRecords, undefined);
  const hydrated = useHydrated();
  const rows = state?.ok ? state.rows : null;
  return (
    <>
      <form action={action} aria-label={t("form")} className="surface p-4">
        <input type="hidden" name="entity" value={entity} />
        <FieldGroup>
          {state && !state.ok ? (
            <Alert variant="destructive">
              <AlertDescription data-error={state.error} className="flex flex-col gap-1">
                <span>{t(`error.${state.error}`, { max: CSV_MAX_ROWS })}</span>
                {state.error === "columns" ? (
                  <>
                    {state.unknown.length ? <span>{t("unknownColumns", { names: state.unknown.join(", ") })}</span> : null}
                    {state.missing.length ? <span>{t("missingColumns", { names: state.missing.join(", ") })}</span> : null}
                    {state.repeated.length ? <span>{t("repeatedColumns", { names: state.repeated.join(", ") })}</span> : null}
                  </>
                ) : null}
              </AlertDescription>
            </Alert>
          ) : null}
          {lead ? (
            <>
              <p className="text-sm text-muted-foreground">{t("leadBatch")}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="placement">{crm("department")}</FieldLabel>
                  <NativeSelect id="placement" name="placement" required defaultValue={lead.defaultPlace ?? ""} className="w-full">
                    <NativeSelectOption value="" disabled>
                      {crm("write.choose")}
                    </NativeSelectOption>
                    {lead.places.map((p) => (
                      <NativeSelectOption key={p.value} value={p.value}>
                        {`${p.branch} · ${p.department}`}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
                <Field>
                  <FieldLabel htmlFor="leadSource">{crm("source")}</FieldLabel>
                  <NativeSelect id="leadSource" name="leadSource" required defaultValue={lead.leadSources.includes("manual_entry") ? "manual_entry" : ""} className="w-full">
                    <NativeSelectOption value="" disabled>
                      {crm("write.choose")}
                    </NativeSelectOption>
                    {lead.leadSources.map((c) => (
                      <NativeSelectOption key={c} value={c}>
                        {codeLabel(crm, "leadSource", c)}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
              </div>
            </>
          ) : null}
          <Field>
            <FieldLabel htmlFor="file">{t("file")}</FieldLabel>
            <Input id="file" name="file" type="file" required accept=".csv,text/csv" aria-describedby="file-hint" className="cursor-pointer" />
            <FieldDescription id="file-hint">{t("fileHint", { max: CSV_MAX_ROWS })}</FieldDescription>
          </Field>
          <Button type="submit" disabled={!hydrated || pending} className="w-fit">
            {pending ? t("pending") : t("submit")}
          </Button>
        </FieldGroup>
      </form>
      {rows ? <ImportResult rows={rows} /> : null}
    </>
  );
}

function ImportResult({ rows }: { rows: ImportRow[] }) {
  const t = useTranslations("Import");
  const counts = STATUSES.map((s) => [s, rows.filter((r) => r.status === s).length] as const).filter(([, n]) => n > 0);
  return (
    <Surface className="flex flex-col gap-3 p-4">
      <h2 className="text-base font-semibold">
        {t("result")}
      </h2>
      <p role="status" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {counts.map(([s, n]) => (
          <span key={s} data-status={s}>
            {t(`count.${s}`, { count: n })}
          </span>
        ))}
      </p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("line")}</TableHead>
            <TableHead>{t("record")}</TableHead>
            <TableHead>{t("outcome")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.line} data-status={r.status}>
              <TableCell className="tabular-nums">{r.line}</TableCell>
              <TableCell className="whitespace-normal break-words">{r.href ? <Link href={r.href} className="font-medium underline-offset-4 hover:text-mod hover:underline">{r.label || t("open")}</Link> : <bdi>{r.label}</bdi>}</TableCell>
              <TableCell className="whitespace-normal">{t(`status.${r.status}`)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Surface>
  );
}
