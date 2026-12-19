"use client";

import { Bell, CircleHelp, Compass, FileUp, Search, type LucideIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Suspense, use, useEffect, useRef, useState } from "react";
import { SETTINGS, sectionsFor } from "@/components/app/sections";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { GENERAL_TOPICS, type Guide, loadGuide, parts, topicOf, topicsFor, type TopicKey } from "@/help/guide";
import { usePathname } from "@/i18n/navigation";
import { cn } from "cn";

const GENERAL_ICONS: Record<(typeof GENERAL_TOPICS)[number], LucideIcon> = { start: Compass, search: Search, notifications: Bell, import: FileUp };
const isGeneral = (key: TopicKey): key is (typeof GENERAL_TOPICS)[number] => (GENERAL_TOPICS as readonly string[]).includes(key);

type Props = { modules: readonly string[]; open: boolean; onOpenChange: (open: boolean) => void };

/**
 * Help, in the same place on every page (WCAG 2.2 Consistent Help): a side panel that opens on the guide of the page the
 * reader is on, then offers the other topics their role opens, in the language of the app. The page stays where it is.
 */
export function Help({ modules, open, onOpenChange }: Props) {
  const t = useTranslations("Help");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DialogTrigger asChild>
            <Button type="button" variant="ghost" size="sm" className="max-lg:size-9 max-lg:px-0" data-testid="help-open">
              <CircleHelp aria-hidden className="size-4" />
              {/* The name is the label itself, read where only the icon shows (WCAG 2.5.3). */}
              <span className="max-lg:sr-only">{t("title")}</span>
            </Button>
          </DialogTrigger>
        </TooltipTrigger>
        <TooltipContent className="lg:hidden">{t("title")}</TooltipContent>
      </Tooltip>
      <DialogContent
        data-testid="help-panel"
        className={cn(
          "start-auto end-0 top-0 flex h-dvh max-w-[min(100%,26rem)] translate-x-0 translate-y-0 flex-col gap-0 rounded-none p-0 sm:max-w-[26rem] sm:rounded-s-2xl rtl:translate-x-0",
          "data-open:zoom-in-100 data-open:slide-in-from-bottom-0 data-open:slide-in-from-right-16 rtl:data-open:slide-in-from-left-16 data-closed:zoom-out-100",
        )}
      >
        <div className="border-b p-4 pe-12">
          <DialogTitle className="flex items-center gap-2">
            <CircleHelp aria-hidden className="size-5 text-primary" />
            {t("title")}
          </DialogTitle>
          <DialogDescription className="mt-1.5">{t("description")}</DialogDescription>
        </div>
        <Panel modules={modules} />
      </DialogContent>
    </Dialog>
  );
}

/** Mounted with each opening, so it starts on the page's own topic. */
function Panel({ modules }: { modules: readonly string[] }) {
  const locale = useLocale();
  // A guide that cannot be fetched (offline, or a new release since the page loaded) is said here, never a broken page.
  const [guide] = useState(() => loadGuide(locale).catch(() => null));
  return (
    <Suspense fallback={<Loading />}>
      <Topics guide={guide} modules={modules} />
    </Suspense>
  );
}

function Topics({ guide: loading, modules }: { guide: Promise<Guide | null>; modules: readonly string[] }) {
  const t = useTranslations("Help");
  const nav = useTranslations("Nav");
  const guide = use(loading);
  const page = topicOf(usePathname());
  const [shown, setShown] = useState<TopicKey>(page);
  const scroller = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const picked = useRef(false);
  // A topic picked from the list is read from its top, so focus moves to its heading once that heading is on screen.
  useEffect(() => {
    if (!picked.current) return;
    scroller.current?.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [shown]);
  if (!guide) return <p className="p-4 text-muted-foreground" role="alert">{t("failed")}</p>;

  const name = (key: TopicKey) => (isGeneral(key) ? t(`topic.${key}`) : nav(key));
  const icons = new Map(sectionsFor(modules).map((s) => [s.key, s.icon]));
  const icon = (key: TopicKey) => (isGeneral(key) ? GENERAL_ICONS[key] : (icons.get(key) ?? SETTINGS.icon));
  const show = (key: TopicKey) => {
    picked.current = true;
    setShown(key);
  };
  const topic = guide[shown];
  return (
    <div ref={scroller} className="flex-1 overflow-y-auto overscroll-contain p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
      <article key={shown} className="page-rise" data-testid={`help-topic-${shown}`}>
        {shown === page ? <p className="mb-1 text-xs font-medium text-primary">{t("thisPage")}</p> : null}
        <h3 ref={heading} tabIndex={-1} className="text-lg font-semibold outline-none">
          {name(shown)}
        </h3>
        <p className="mt-1 leading-relaxed text-muted-foreground">
          <Line text={topic.about} />
        </p>
        <ol className="mt-4 flex flex-col gap-3">
          {topic.steps.map((step, i) => (
            <li key={step} className="flex gap-3 leading-relaxed">
              <span aria-hidden className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary tabular-nums">
                {i + 1}
              </span>
              <span className="min-w-0">
                <Line text={step} />
              </span>
            </li>
          ))}
        </ol>
        {topic.tips ? (
          <div className="mt-4 rounded-lg bg-muted/60 p-3">
            <h4 className="text-xs font-semibold">{t("tips")}</h4>
            <ul className="mt-1.5 flex flex-col gap-1.5 leading-relaxed">
              {topic.tips.map((tip) => (
                <li key={tip}>
                  <Line text={tip} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </article>
      <nav aria-labelledby="help-topics" className="mt-6 border-t pt-4">
        <h3 id="help-topics" className="text-xs font-semibold text-muted-foreground">
          {t("topics")}
        </h3>
        <ul className="mt-2 grid grid-cols-2 gap-1">
          {topicsFor(modules).map((key) => {
            const Icon = icon(key);
            return (
              <li key={key}>
                <button
                  type="button"
                  aria-current={key === shown ? "true" : undefined}
                  onClick={() => show(key)}
                  className={cn(
                    "flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-start text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                    key === shown ? "bg-primary/10 font-medium text-primary" : "hover:bg-muted active:bg-muted",
                  )}
                >
                  <Icon aria-hidden className="size-4 shrink-0" />
                  <span className="min-w-0">{name(key)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

/** A line of the guide, with each label exactly as the screen shows it. */
function Line({ text }: { text: string }) {
  const t = useTranslations();
  // The keys come from the guide, not the source, so their type is only string; guide.test.ts checks each one exists.
  const label = t as unknown as (key: string) => string;
  return parts(text).map((part, i) => ("label" in part ? <strong key={i} className="font-semibold text-foreground">{label(part.label)}</strong> : part.text));
}

function Loading() {
  return (
    <div aria-busy className="flex flex-col gap-3 p-4">
      <Skeleton className="h-6 w-1/2" />
      {["w-full", "w-5/6", "w-11/12", "w-3/4"].map((w) => (
        <Skeleton key={w} className={cn("h-4", w)} />
      ))}
    </div>
  );
}
