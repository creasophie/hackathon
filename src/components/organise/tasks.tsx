import Link from "next/link";
import { Badge, Card, EmptyState, StatusBadge } from "@/components/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { claimTask, createTask, setTaskStatus, unassignTask } from "@/app/organise/actions";
import { TASK_PRIORITIES, TASK_STATUSES, type TaskRow } from "@/lib/organise";
import type { CurrentUser } from "@/lib/session";
import { formatDate, humanize } from "@/lib/utils";
import { ActionForm } from "./action-form";

const priorityTone = { low: "muted", normal: "neutral", high: "signal", critical: "danger" } as const;

export function TaskCard({ task, viewer, path, showStream = false }: { task: TaskRow; viewer: CurrentUser | null; path: string; showStream?: boolean }) {
  const mine = viewer && task.assigneeId === viewer.id;
  return (
    <Card className="grid gap-3 p-4 sm:p-4">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={task.status} />
        <Badge tone={priorityTone[task.priority]}>{task.priority}</Badge>
        {task.dueDate ? <span className="font-mono text-xs text-ivory-mute">due {formatDate(task.dueDate)}</span> : null}
      </div>
      <div>
        <p className="font-medium leading-snug">{task.title}</p>
        {task.description ? <p className="mt-1 line-clamp-3 text-sm text-ivory-dim">{task.description}</p> : null}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ivory-mute">
        {showStream && task.workstreamSlug ? (
          <Link href={`/organise/${task.workstreamSlug}`} className="hover:text-ivory">
            {task.workstreamTitle}
          </Link>
        ) : null}
        {task.milestoneTitle ? <span>→ {task.milestoneTitle}</span> : null}
        <span>{task.assigneeName ? `Owner: ${task.assigneeName}` : "Unclaimed"}</span>
      </div>
      {viewer ? (
        <div className="flex flex-wrap gap-1.5">
          {TASK_STATUSES.filter((s) => s !== task.status).map((s) => (
            <form key={s} action={setTaskStatus}>
              <input type="hidden" name="id" value={task.id} />
              <input type="hidden" name="status" value={s} />
              <input type="hidden" name="path" value={path} />
              <button type="submit" className="rounded-full px-2.5 py-1 font-mono text-[0.68rem] uppercase tracking-wider text-ivory-dim ring-1 ring-inset ring-line hover:text-ivory hover:ring-line-strong">
                → {humanize(s)}
              </button>
            </form>
          ))}
          {!task.assigneeId ? (
            <form action={claimTask}>
              <input type="hidden" name="id" value={task.id} />
              <input type="hidden" name="path" value={path} />
              <button type="submit" className="rounded-full bg-signal px-2.5 py-1 font-mono text-[0.68rem] uppercase tracking-wider text-ink hover:bg-ivory">
                Claim
              </button>
            </form>
          ) : mine ? (
            <form action={unassignTask}>
              <input type="hidden" name="id" value={task.id} />
              <input type="hidden" name="path" value={path} />
              <button type="submit" className="rounded-full px-2.5 py-1 font-mono text-[0.68rem] uppercase tracking-wider text-danger ring-1 ring-inset ring-danger/40 hover:bg-danger/10">
                Unassign me
              </button>
            </form>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

export function Kanban({ tasks, viewer, path, showStream = false }: { tasks: TaskRow[]; viewer: CurrentUser | null; path: string; showStream?: boolean }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {TASK_STATUSES.map((s) => {
        const col = tasks.filter((t) => t.status === s);
        return (
          <div key={s} className="grid content-start gap-3 rounded-[var(--radius)] bg-ink/40 p-3 ring-1 ring-inset ring-line">
            <div className="flex items-center justify-between px-1">
              <StatusBadge status={s} />
              <span className="font-mono text-xs text-ivory-mute">{col.length}</span>
            </div>
            {col.length ? (
              col.map((t) => <TaskCard key={t.id} task={t} viewer={viewer} path={path} showStream={showStream} />)
            ) : (
              <p className="px-1 py-4 text-center text-xs text-ivory-mute">Nothing {humanize(s).toLowerCase()} yet.</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function TaskForm({
  viewer,
  path,
  workstreamId,
  groupId,
  workstreams,
  milestones,
}: {
  viewer: CurrentUser | null;
  path: string;
  workstreamId?: string;
  groupId?: string;
  workstreams?: { id: string; title: string }[];
  milestones: { id: string; title: string; dueDate: string }[];
}) {
  if (!viewer)
    return (
      <EmptyState
        title="Pick up the work"
        body="Sign in to create tasks, claim them and move them across the board."
        action={
          <Link href={`/login?next=${encodeURIComponent(path)}`} className="text-signal underline">
            Sign in
          </Link>
        }
      />
    );
  return (
    <Card>
      <h3 className="display mb-4 text-2xl">New task</h3>
      <ActionForm action={createTask} submitLabel="Create task" pendingLabel="Creating…">
        <input type="hidden" name="path" value={path} />
        {workstreamId ? <input type="hidden" name="workstreamId" value={workstreamId} /> : null}
        {groupId ? <input type="hidden" name="groupId" value={groupId} /> : null}
        <Field label="Title" htmlFor="t-title">
          <Input id="t-title" name="title" required minLength={3} placeholder="e.g. Draft the venue requirements list" />
        </Field>
        <Field label="Description" htmlFor="t-desc">
          <Textarea id="t-desc" name="description" rows={3} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Priority" htmlFor="t-prio">
            <Select id="t-prio" name="priority" defaultValue="normal">
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {humanize(p)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Due date" htmlFor="t-due">
            <Input id="t-due" name="dueDate" type="date" />
          </Field>
        </div>
        {!workstreamId && workstreams ? (
          <Field label="Workstream" htmlFor="t-ws">
            <Select id="t-ws" name="workstreamId" defaultValue="">
              <option value="">None</option>
              {workstreams.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.title}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        <Field label="Milestone" htmlFor="t-ms">
          <Select id="t-ms" name="milestoneId" defaultValue="">
            <option value="">None</option>
            {milestones.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title} ({formatDate(m.dueDate)})
              </option>
            ))}
          </Select>
        </Field>
        <label className="flex items-center gap-2 text-sm text-ivory-dim">
          <input type="checkbox" name="assignSelf" className="accent-[var(--signal)]" /> Assign to me
        </label>
      </ActionForm>
    </Card>
  );
}
