import type { LucideIcon } from "lucide-react";
import type { getFormatter } from "next-intl/server";
import { Badge } from "@/components/ui/badge";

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

/**
 * An amount in its currency when one is known; a bare number otherwise, so no currency is ever guessed. The space beside
 * the currency is an ordinary one, so a narrow card breaks the line there and never inside the currency's own letters.
 */
export function money(format: Formatter, value: number | null | undefined, currency: string | null | undefined) {
  if (value == null) return null;
  return currency ? format.number(value, { style: "currency", currency }).replace(/\u00a0/g, " ") : format.number(value);
}

/** Text that always reads left to right (phones, emails), kept whole inside Arabic lines. */
export function Ltr({ children }: { children: React.ReactNode }) {
  return <bdi dir="ltr">{children}</bdi>;
}

/**
 * Each lead status in its stage's tone, so a list reads at a glance: new sky, being worked indigo, in the sale violet,
 * won emerald, closed without a sale muted. The colour only repeats the label, never replaces it; the 800 text on its
 * own 10% tint (300 in dark) keeps WCAG AA.
 */
const STATUS_TONE: Record<string, string> = {
  new: "border-sky-600/20 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  assigned: "border-indigo-600/20 bg-indigo-500/10 text-indigo-800 dark:text-indigo-300",
  contacted: "border-indigo-600/20 bg-indigo-500/10 text-indigo-800 dark:text-indigo-300",
  qualified: "border-violet-600/20 bg-violet-500/10 text-violet-800 dark:text-violet-300",
  quotation_sent: "border-violet-600/20 bg-violet-500/10 text-violet-800 dark:text-violet-300",
  negotiation: "border-amber-600/25 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  won: "border-emerald-600/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  converted: "border-emerald-600/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
};

export function StatusBadge({ t, code }: { t: Labels; code: string }) {
  return (
    <Badge variant="outline" data-status={code} className={STATUS_TONE[code] ?? "bg-muted text-muted-foreground"}>
      {codeLabel(t, "leadStatus", code)}
    </Badge>
  );
}

/** Each quotation status in its own tone: a draft slate, sent sky, accepted emerald, rejected red, expired amber, cancelled muted. */
const QUOTATION_TONE: Record<string, string> = {
  draft: "border-slate-600/20 bg-slate-500/10 text-slate-800 dark:text-slate-300",
  sent: "border-sky-600/20 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  accepted: "border-emerald-600/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  rejected: "border-destructive/25 bg-destructive/10 text-destructive",
  expired: "border-amber-600/25 bg-amber-500/10 text-amber-800 dark:text-amber-300",
};

export function QuotationStatusBadge({ t, code }: { t: Labels; code: string }) {
  return (
    <Badge variant="outline" data-status={code} className={QUOTATION_TONE[code] ?? "bg-muted text-muted-foreground"}>
      {codeLabel(t, "quotationStatus", code)}
    </Badge>
  );
}

/**
 * Each booking status in its own tone: work not yet started slate, waiting amber, in hand sky, issued and completed
 * emerald, a reissue violet, void, refunded and cancelled red. Items share the scale (a no-show is red).
 */
const BOOKING_TONE: Record<string, string> = {
  draft: "border-slate-600/20 bg-slate-500/10 text-slate-800 dark:text-slate-300",
  pending: "border-amber-600/25 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  pending_approval: "border-amber-600/25 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  confirmed: "border-sky-600/20 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  in_progress: "border-blue-600/20 bg-blue-500/10 text-blue-800 dark:text-blue-300",
  issued: "border-emerald-600/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  completed: "border-emerald-600/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  reissue: "border-violet-600/20 bg-violet-500/10 text-violet-800 dark:text-violet-300",
  void: "border-destructive/25 bg-destructive/10 text-destructive",
  refunded: "border-destructive/25 bg-destructive/10 text-destructive",
  cancelled: "border-destructive/25 bg-destructive/10 text-destructive",
  no_show: "border-destructive/25 bg-destructive/10 text-destructive",
};

export function BookingStatusBadge({ t, code }: { t: Labels; code: string }) {
  return (
    <Badge variant="outline" data-status={code} className={BOOKING_TONE[code] ?? "bg-muted text-muted-foreground"}>
      {codeLabel(t, "bookingStatus", code)}
    </Badge>
  );
}

export function BookingItemStatusBadge({ t, code }: { t: Labels; code: string }) {
  return (
    <Badge variant="outline" data-status={code} className={BOOKING_TONE[code] ?? "bg-muted text-muted-foreground"}>
      {codeLabel(t, "bookingItemStatus", code)}
    </Badge>
  );
}

/**
 * The service desk's statuses on one scale: just in slate, acknowledged or being worked sky and blue, waiting amber,
 * escalated red, resolved emerald, closed muted. Service requests, complaints and conversations share it.
 */
const DESK_TONE: Record<string, string> = {
  requested: "border-slate-600/20 bg-slate-500/10 text-slate-800 dark:text-slate-300",
  new: "border-slate-600/20 bg-slate-500/10 text-slate-800 dark:text-slate-300",
  open: "border-slate-600/20 bg-slate-500/10 text-slate-800 dark:text-slate-300",
  acknowledged: "border-sky-600/20 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  assigned: "border-sky-600/20 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  in_progress: "border-blue-600/20 bg-blue-500/10 text-blue-800 dark:text-blue-300",
  awaiting_customer: "border-amber-600/25 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  awaiting_supplier: "border-amber-600/25 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  pending_customer: "border-amber-600/25 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  pending_internal: "border-amber-600/25 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  escalated: "border-destructive/25 bg-destructive/10 text-destructive",
  resolved: "border-emerald-600/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
};

/** A service request, complaint or conversation status; `group` is its catalog (serviceRequestStatus, complaintStatus, conversationStatus). */
export function DeskStatusBadge({ t, group, code }: { t: Labels; group: "serviceRequestStatus" | "complaintStatus" | "conversationStatus"; code: string }) {
  return (
    <Badge variant="outline" data-status={code} className={DESK_TONE[code] ?? "bg-muted text-muted-foreground"}>
      {codeLabel(t, group, code)}
    </Badge>
  );
}

/**
 * Finance statuses (FE-7) on one scale: a draft or request in slate, issued or approved sky, being paid out blue, partly
 * paid amber, overdue red, paid or completed emerald; voided, rejected and cancelled muted.
 */
const FINANCE_TONE: Record<string, string> = {
  draft: "border-slate-600/20 bg-slate-500/10 text-slate-800 dark:text-slate-300",
  requested: "border-slate-600/20 bg-slate-500/10 text-slate-800 dark:text-slate-300",
  issued: "border-sky-600/20 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  approved: "border-sky-600/20 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  processing: "border-blue-600/20 bg-blue-500/10 text-blue-800 dark:text-blue-300",
  partially_paid: "border-amber-600/25 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  overdue: "border-destructive/25 bg-destructive/10 text-destructive",
  paid: "border-emerald-600/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  completed: "border-emerald-600/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
};

/** An invoice or refund status; `group` is its catalog. */
export function FinanceStatusBadge({ t, group, code }: { t: Labels; group: "invoiceStatus" | "refundStatus"; code: string }) {
  return (
    <Badge variant="outline" data-status={code} className={FINANCE_TONE[code] ?? "bg-muted text-muted-foreground"}>
      {codeLabel(t, group, code)}
    </Badge>
  );
}

/** A case's severity; only the ones above normal are coloured, so a list draws the eye to what is urgent. */
export function SeverityBadge({ t, group, code }: { t: Labels; group: "serviceRequestSeverity" | "complaintSeverity"; code: string | null }) {
  if (!code) return null;
  const tone =
    code === "urgent" || code === "critical"
      ? "border-destructive/25 bg-destructive/10 text-destructive"
      : code === "high"
        ? "border-orange-600/25 bg-orange-500/10 text-orange-800 dark:text-orange-300"
        : "text-muted-foreground";
  return (
    <Badge variant="outline" data-severity={code} className={tone}>
      {codeLabel(t, group, code)}
    </Badge>
  );
}

export function PriorityBadge({ t, code }: { t: Labels; code: string | null }) {
  if (!code) return null;
  const tone = code === "urgent" ? "border-destructive/25 bg-destructive/10 text-destructive" : code === "high" ? "border-orange-600/25 bg-orange-500/10 text-orange-800 dark:text-orange-300" : "text-muted-foreground";
  return (
    <Badge variant="outline" data-priority={code} className={tone}>
      {codeLabel(t, "priorityCode", code)}
    </Badge>
  );
}

/** The empty state of a list or section: announced to screen readers, not only shown, with an optional next step. */
export function Empty({ icon: Icon, action, children }: { icon?: LucideIcon; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-surface px-4 py-10 text-center">
      {Icon ? (
        <span aria-hidden className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Icon className="size-5" />
        </span>
      ) : null}
      <p role="status" className="max-w-sm text-sm text-muted-foreground">
        {children}
      </p>
      {action}
    </div>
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
    <dl className="grid grid-cols-1 gap-x-8 gap-y-4 surface p-5 text-sm sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label} className="flex min-w-0 flex-col gap-0.5">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-medium break-words">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

/** One detail of a list row: an icon, its label for screen readers, and the value. */
export function Detail({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <Icon aria-hidden className="size-3.5 shrink-0" />
      <span className="sr-only">{label}: </span>
      {/* bdi: a Latin name keeps its own direction inside an Arabic line ("Co." not ".Co"), and the reverse. */}
      <bdi className="break-words">{children}</bdi>
    </span>
  );
}
