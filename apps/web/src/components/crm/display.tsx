import type { getFormatter } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { CLOSED_STATUSES } from "@/lib/crm-params";

/** The Crm translator as the display parts use it; the messages are untyped, so keys are plain strings. */
export type Labels = {
  (key: string, values?: Record<string, string | number | Date>): string;
  has(key: string): boolean;
};
export type Formatter = Awaited<ReturnType<typeof getFormatter>>;

/** A catalog code in the reader's language; a code with no message yet shows as itself, never as a blank. */
export function codeLabel(t: Labels, group: string, code: string | null | undefined) {
  if (!code) return null;
  return t.has(`${group}.${code}`) ? t(`${group}.${code}`) : code;
}

/** A timestamp in Cairo time (request.ts), with the machine value kept on the element for tools and tests. */
export function When({ value, format, fallback }: { value: string | null | undefined; format: Formatter; fallback?: string }) {
  if (!value) return fallback ? <span className="text-muted-foreground">{fallback}</span> : null;
  return <time dateTime={value}>{format.dateTime(new Date(value), { dateStyle: "medium", timeStyle: "short" })}</time>;
}

/** An amount in its currency when one is known; a bare number otherwise, so no currency is ever guessed. */
export function money(format: Formatter, value: number | null | undefined, currency: string | null | undefined) {
  if (value == null) return null;
  return currency ? format.number(value, { style: "currency", currency }) : format.number(value);
}

/** Text that always reads left to right (phones, emails), kept whole inside Arabic lines. */
export function Ltr({ children }: { children: React.ReactNode }) {
  return <bdi dir="ltr">{children}</bdi>;
}

const CLOSED: readonly string[] = CLOSED_STATUSES;

export function StatusBadge({ t, code }: { t: Labels; code: string }) {
  const variant = !CLOSED.includes(code) ? "secondary" : code === "won" || code === "converted" ? "default" : "outline";
  return (
    <Badge variant={variant} data-status={code}>
      {codeLabel(t, "leadStatus", code)}
    </Badge>
  );
}

export function PriorityBadge({ t, code }: { t: Labels; code: string | null }) {
  if (!code) return null;
  return (
    <Badge variant={code === "urgent" ? "destructive" : "outline"} data-priority={code}>
      {codeLabel(t, "priorityCode", code)}
    </Badge>
  );
}

/** The empty state of a list or section: announced to screen readers, not only shown. */
export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="rounded-lg border border-dashed bg-background px-3 py-6 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}

/** A titled block of a detail page. */
export function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-base font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Label and value pairs; a missing value shows a dash, not an empty cell. */
export function Facts({ items }: { items: [label: string, value: React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-lg border bg-background p-4 text-sm sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label} className="flex min-w-0 flex-col gap-0.5">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-medium break-words">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The page heading with its back link and the badges that summarise the record. */
export function PageTitle({ title, meta, children }: { title: string; meta?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      {children}
      <h1 className="text-2xl font-semibold tracking-tight break-words">{title}</h1>
      {meta ? <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">{meta}</div> : null}
    </div>
  );
}
