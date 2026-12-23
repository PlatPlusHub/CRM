import { ListTodo } from "lucide-react";
import { useTranslations } from "next-intl";
import { getFormatter, setRequestLocale } from "next-intl/server";
import { Suspense, use } from "react";
import { Disclosure } from "@/components/app/disclosure";
import { Page, PageHeader } from "@/components/app/page";
import { Busy } from "@/components/crm/busy";
import { Empty } from "@/components/crm/display";
import { TaskList } from "@/components/crm/task-list";
import { BulkTasksForm, TaskForm } from "@/components/crm/write-forms";
import { Link } from "@/i18n/navigation";
import { getBranchView } from "@/lib/branch-view";
import { getLabels } from "@/lib/company-names";
import { getTaskOptions, listTasks, type TaskRow } from "@/lib/crm";
import { TASK_GROUPS, TASK_VIEWS, taskGroup, taskView } from "@/lib/crm-params";
import { requireStaff } from "@/lib/dal";

export default function TasksPage({ params, searchParams }: PageProps<"/[locale]/app/tasks">) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Crm");
  return (
    <Page accent="tasks">
      <PageHeader icon={ListTodo} title={t("tasks.title")} />
      <Suspense fallback={<Busy />}>
        <Tasks locale={locale} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Tasks({ locale, searchParams }: { locale: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff(locale);
  const view = taskView((await searchParams).view);
  const branch = (await getBranchView())?.id;
  const [{ rows, total, names }, options, t, format] = await Promise.all([listTasks({ view, branch }), getTaskOptions(), getLabels(locale), getFormatter({ locale })]);
  const now = new Date();
  const taskKey = crypto.randomUUID();
  const back = view === "mine" ? "/app/tasks" : `/app/tasks?view=${view}`;
  const groups =
    view === "done"
      ? [{ key: "done", rows }]
      : TASK_GROUPS.map((key) => ({ key, rows: rows.filter((r) => taskGroup(r.due_at, r.task_status_code, now) === key) })).filter((g) => g.rows.length);
  return (
    <>
      <nav aria-label={t("tasks.label")} className="flex flex-wrap gap-1 border-b">
        {TASK_VIEWS.map((v) => (
          <Link
            key={v}
            href={v === "mine" ? "/app/tasks" : `/app/tasks?view=${v}`}
            aria-current={v === view ? "page" : undefined}
            className="-mb-px border-b-2 border-transparent px-3 py-2 text-sm text-muted-foreground hover:text-foreground aria-[current=page]:border-mod aria-[current=page]:font-medium aria-[current=page]:text-foreground"
          >
            {t(`tasks.views.${v}`)}
          </Link>
        ))}
      </nav>
      {options.mayCreate && view !== "done" ? (
        <Disclosure title={t("tasks.new")}>
          <TaskForm key={taskKey} idempotencyKey={taskKey} back={back} options={options} />
        </Disclosure>
      ) : null}
      {view !== "done" && (options.mayMove || options.mayAssign) ? (
        <BulkTasksForm
          tasks={rows.map((r) => ({ id: r.id, title: r.title, status: r.task_status_code, owner: r.owner_user_id }))}
          mayMove={options.mayMove}
          assignees={options.assignees}
        />
      ) : null}
      {rows.length ? (
        <>
          {/* The count only above rows: an empty list says so once, in the empty state. */}
          <p role="status" className="text-sm text-muted-foreground">
            {total > rows.length ? t("tasks.shown", { shown: rows.length, total }) : t("tasks.count", { count: rows.length })}
          </p>
          {groups.map((g) => (
            <Group key={g.key} id={`group-${g.key}`} title={t(`tasks.group.${g.key}`)} rows={g.rows} names={names} t={t} format={format} back={back} options={options} />
          ))}
        </>
      ) : (
        <Empty icon={ListTodo}>{t(`tasks.empty.${view}`)}</Empty>
      )}
    </>
  );
}

function Group({ id, title, rows, ...rest }: { id: string; title: string; rows: TaskRow[] } & Omit<React.ComponentProps<typeof TaskList>, "rows">) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="text-sm font-semibold text-muted-foreground">
        {title} <span className="font-normal">({rows.length})</span>
      </h2>
      <TaskList rows={rows} {...rest} />
    </section>
  );
}
