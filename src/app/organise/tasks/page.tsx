import Link from "next/link";
import { EmptyState, PageHeader, Section } from "@/components/ui";
import { Kanban, TaskCard, TaskForm } from "@/components/organise/tasks";
import { getMilestones, getTasks, getWorkstreams, TASK_STATUSES } from "@/lib/organise";
import { getCurrentUser } from "@/lib/session";
import { cn, humanize } from "@/lib/utils";

export const metadata = { title: "All tasks" };

function chip(active: boolean) {
  return cn("shrink-0 rounded-full px-3 py-1.5 text-sm transition", active ? "bg-ivory text-ink" : "text-ivory-dim ring-1 ring-inset ring-line hover:text-ivory");
}

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ status?: string; ws?: string }> }) {
  const sp = await searchParams;
  const status = TASK_STATUSES.includes(sp.status as never) ? sp.status : undefined;
  const [viewer, streams, milestones] = await Promise.all([getCurrentUser(), getWorkstreams(), getMilestones()]);
  const ws = streams.find((w) => w.slug === sp.ws);
  const tasks = await getTasks({ status, workstreamId: ws?.id });
  const href = (p: { status?: string; ws?: string }) => {
    const q = new URLSearchParams();
    if (p.status) q.set("status", p.status);
    if (p.ws) q.set("ws", p.ws);
    const s = q.toString();
    return `/organise/tasks${s ? `?${s}` : ""}`;
  };
  const path = href({ status, ws: ws?.slug });

  return (
    <>
      <PageHeader eyebrow="Organise · Tasks" title="The whole board" lede="Every task across every workstream. Filter, claim, move it forward." />
      <Section>
        <div className="grid gap-3">
          <div className="flex flex-wrap gap-2">
            <Link href={href({ ws: ws?.slug })} className={chip(!status)}>All statuses</Link>
            {TASK_STATUSES.map((s) => (
              <Link key={s} href={href({ status: s, ws: ws?.slug })} className={chip(status === s)}>
                {humanize(s)}
              </Link>
            ))}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <Link href={href({ status })} className={chip(!ws)}>All streams</Link>
            {streams.map((w) => (
              <Link key={w.id} href={href({ status, ws: w.slug })} className={chip(ws?.id === w.id)}>
                {w.title}
              </Link>
            ))}
          </div>
        </div>
        <div className="mt-8">
          {tasks.length === 0 ? (
            <EmptyState title="No tasks match" body="Clear a filter, or create the task that is missing below." />
          ) : status ? (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {tasks.map((t) => (
                <TaskCard key={t.id} task={t} viewer={viewer} path={path} showStream />
              ))}
            </div>
          ) : (
            <Kanban tasks={tasks} viewer={viewer} path={path} showStream />
          )}
        </div>
      </Section>
      <div className="wrap max-w-2xl pb-16">
        <TaskForm viewer={viewer} path={path} workstreams={streams} workstreamId={ws?.id} milestones={milestones} />
      </div>
    </>
  );
}
