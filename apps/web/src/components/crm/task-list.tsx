import { CalendarClock, UserRound } from "lucide-react";
import { codeLabel, Empty, type Formatter, type Labels, PriorityBadge, Section, When } from "@/components/crm/display";
import { TaskForm, TaskHandOver, TaskMoves } from "@/components/crm/write-forms";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import { getTaskOptions, getTasksFor, type TaskOptions, type TaskRow } from "@/lib/crm";
import { OPEN_TASK_STATUSES, type TaskRelated } from "@/lib/crm-params";

const OPEN: readonly string[] = OPEN_TASK_STATUSES;

function TaskStatusBadge({ t, code }: { t: Labels; code: string }) {
  const variant = code === "overdue" ? "destructive" : code === "completed" ? "default" : OPEN.includes(code) ? "secondary" : "outline";
  return (
    <Badge variant={variant} data-status={code}>
      {codeLabel(t, "taskStatus", code)}
    </Badge>
  );
}

/**
 * Tasks as cards: what, when, whose and for which record, with the moves and the hand-over the caller's permissions
 * allow. The database still decides each write; the controls only mirror the permission keys.
 */
export function TaskList({ t, format, rows, names, back, options }: { t: Labels; format: Formatter; rows: TaskRow[]; names?: Map<string, string>; back: string; options: Pick<TaskOptions, "mayMove" | "mayAssign" | "assignees"> }) {
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((task) => {
        const open = OPEN.includes(task.task_status_code);
        const linked = names && task.related_entity_type && task.related_entity_id ? { type: task.related_entity_type, id: task.related_entity_id, name: names.get(task.related_entity_id) } : null;
        return (
          <li key={task.id} data-testid="task-row" data-status={task.task_status_code} className="flex flex-col gap-3 surface p-3 sm:p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 flex-col gap-1">
                <p className={open ? "font-medium break-words" : "font-medium break-words text-muted-foreground line-through"}>{task.title}</p>
                {task.description ? <p className="text-sm whitespace-pre-line text-muted-foreground">{task.description}</p> : null}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="outline">{codeLabel(t, "taskType", task.task_type_code)}</Badge>
                <TaskStatusBadge t={t} code={task.task_status_code} />
                <PriorityBadge t={t} code={task.priority_code} />
              </div>
            </div>
            <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <dt>
                  <CalendarClock aria-hidden className="size-4" />
                  <span className="sr-only">{open ? t("tasks.due") : t("tasks.finishedAt")}</span>
                </dt>
                <dd>{open ? <When value={task.due_at} format={format} fallback={t("tasks.group.none")} /> : <When value={task.completed_at ?? task.updated_at} format={format} />}</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <dt>
                  <UserRound aria-hidden className="size-4" />
                  <span className="sr-only">{t("tasks.owner")}</span>
                </dt>
                <dd>{task.owner?.full_name ?? t("unassigned")}</dd>
              </div>
              {linked ? (
                <div className="flex items-center gap-1.5">
                  <dt>{t("tasks.linkedTo")}</dt>
                  <dd>
                    {linked.name ? (
                      <Link href={linked.type === "lead" ? `/app/leads/${linked.id}` : `/app/customers/${linked.id}`} className="font-medium text-foreground underline-offset-4 hover:underline">
                        {linked.name}
                      </Link>
                    ) : (
                      t("tasks.hidden")
                    )}
                  </dd>
                </div>
              ) : null}
            </dl>
            {open && (options.mayMove || options.mayAssign) ? (
              <div className="flex flex-col gap-2 border-t pt-3">
                {options.mayMove ? <TaskMoves taskId={task.id} from={task.task_status_code} back={back} /> : null}
                {options.mayAssign && task.owner_user_id ? <TaskHandOver taskId={task.id} current={task.owner_user_id} back={back} assignees={options.assignees} /> : null}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * A record's tasks (a lead's or a customer's) with the form for a new one linked to it. Read after the page's own
 * dynamic reads, so each render, and each return after a write, gives the form a new idempotency key. `taskType` is the
 * kind the new task starts with when a page asks for one.
 */
export async function RecordTasks({ t, format, type, id, taskType }: { t: Labels; format: Formatter; type: TaskRelated; id: string; taskType?: string }) {
  const [rows, options] = await Promise.all([getTasksFor(type, id), getTaskOptions()]);
  const idempotencyKey = crypto.randomUUID();
  const back = type === "lead" ? `/app/leads/${id}` : `/app/customers/${id}`;
  return (
    <Section id="tasks" title={t("tasks.title")}>
      {rows.length ? <TaskList t={t} format={format} rows={rows} back={back} options={options} /> : <Empty>{t("tasks.none")}</Empty>}
      {options.mayCreate ? <TaskForm key={idempotencyKey} idempotencyKey={idempotencyKey} back={back} options={options} related={{ type, id }} taskType={taskType} /> : null}
    </Section>
  );
}
