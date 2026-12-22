import { CircleCheck, CircleDashed } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { getSetupCounts } from "@/lib/crm";
import { getPermissionKeys } from "@/lib/dal";
import { setupSteps } from "@/lib/setup";

/** What a new company still has to put in before work can start; it ticks itself and leaves when it is done. */
export async function SetupChecklist({ locale, modules }: { locale: string; modules: readonly string[] }) {
  const [counts, keys, t, app] = await Promise.all([
    getSetupCounts(),
    getPermissionKeys(),
    getTranslations({ locale, namespace: "Setup" }),
    getTranslations({ locale, namespace: "App" }),
  ]);
  const steps = setupSteps(counts, modules, keys);
  if (steps.length === 0) return null;
  const done = steps.filter((s) => s.done).length;
  return (
    <section aria-labelledby="setup-heading" data-testid="setup">
      <Card>
        <CardHeader>
          <CardTitle>
            <h2 id="setup-heading">{t("title")}</h2>
          </CardTitle>
          <CardDescription>{t("progress", { done, total: steps.length })}</CardDescription>
          <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${(done / steps.length) * 100}%` }} />
          </div>
        </CardHeader>
        <CardContent>
          <ol className="grid gap-x-6 gap-y-3 md:grid-cols-2">
            {steps.map((s) => {
              const Icon = s.done ? CircleCheck : CircleDashed;
              return (
                <li key={s.id} data-step={s.id} data-done={s.done} className="flex items-start gap-3">
                  <Icon aria-hidden className={`mt-0.5 size-5 shrink-0 ${s.done ? "text-primary" : "text-muted-foreground"}`} />
                  <div className="flex min-w-0 flex-col gap-0.5 text-sm">
                    <span className="flex flex-wrap items-center gap-2">
                      <Link href={s.href} className="font-medium underline-offset-4 hover:underline">
                        {t(`step.${s.id}`)}
                      </Link>
                      {s.done ? <Badge variant="secondary">{t("done")}</Badge> : null}
                      {!s.done && s.optional ? <Badge variant="outline">{app("optional")}</Badge> : null}
                    </span>
                    <span className="text-muted-foreground">{t(`hint.${s.id}`)}</span>
                  </div>
                </li>
              );
            })}
          </ol>
        </CardContent>
      </Card>
    </section>
  );
}
