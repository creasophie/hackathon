import Link from "next/link";
import { LiveRefresh } from "@/components/engagement/live-refresh";
import { CardLink, EmptyState, LinkButton, PageHeader, Progress, Section, Stat, StatusBadge } from "@/components/ui";
import { TaskCard } from "@/components/organise/tasks";
import { pickArtwork } from "@/content/artworks";
import { getEvents, getMilestones, getTasks, getTaskStats, getWorkstreams } from "@/lib/organise";
import { getCurrentUser } from "@/lib/session";
import { formatDate, formatDateTime } from "@/lib/utils";

export const metadata = { title: "Organise" };

export default async function OrganisePage() {
  const [viewer, streams, stats, milestones, events] = await Promise.all([
    getCurrentUser(),
    getWorkstreams(),
    getTaskStats(),
    getMilestones(),
    getEvents({ upcomingOnly: true, limit: 6 }),
  ]);
  const myTasks = viewer ? (await getTasks({ assigneeId: viewer.id })).filter((t) => t.status !== "done") : [];
  const upcoming = milestones.filter((m) => m.status !== "done").slice(0, 8);
  const totals = [...stats.values()].reduce((a, s) => ({ total: a.total + s.total, done: a.done + s.done }), { total: 0, done: 0 });

  return (
    <>
      <LiveRefresh />
      <PageHeader
        eyebrow="Organise"
        title="Everything it takes, in the open"
        lede="Every workstream, task, milestone and meeting needed to make the hackathon happen. Pick something up."
        art={pickArtwork("organise", "collective")?.src}
        actions={
          <>
            <LinkButton href="/organise/tasks">All tasks</LinkButton>
            <LinkButton href="/organise/milestones" variant="secondary">Milestones</LinkButton>
            <LinkButton href="/organise/calendar" variant="secondary">Calendar</LinkButton>
            <LinkButton href="/groups" variant="secondary">Groups</LinkButton>
            <LinkButton href="/docs" variant="secondary">Docs</LinkButton>
          </>
        }
      />
      <Section>
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Tasks done" value={`${totals.done}/${totals.total}`} accent="var(--lime)" />
          <Stat label="Open milestones" value={upcoming.length} />
          <Stat label="Workstreams" value={streams.length} />
        </div>
      </Section>

      {viewer ? (
        <Section title="My tasks" eyebrow="Assigned to you">
          {myTasks.length ? (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {myTasks.map((t) => (
                <TaskCard key={t.id} task={t} viewer={viewer} path="/organise" showStream />
              ))}
            </div>
          ) : (
            <EmptyState title="Nothing on your plate" body="Claim an unowned task from any workstream below." action={<LinkButton href="/organise/tasks?status=todo">Find a task</LinkButton>} />
          )}
        </Section>
      ) : null}

      <Section title="Workstreams" eyebrow="Areas of work">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {streams.map((w) => {
            const s = stats.get(w.id) ?? { total: 0, done: 0 };
            const next = milestones.find((m) => m.workstreamId === w.id && m.status !== "done");
            return (
              <CardLink key={w.id} href={`/organise/${w.slug}`} className="grid gap-3">
                <span className="h-1 w-10 rounded-full" style={{ background: w.accent }} />
                <h3 className="display text-2xl">{w.title}</h3>
                <p className="text-sm text-ivory-dim">{w.summary}</p>
                <div className="mt-auto grid gap-1.5">
                  <div className="flex justify-between font-mono text-xs text-ivory-mute">
                    <span>tasks</span>
                    <span>
                      {s.done}/{s.total}
                    </span>
                  </div>
                  <Progress value={s.total ? s.done / s.total : 0} color={w.accent} />
                </div>
                <p className="text-xs text-ivory-mute">{next ? `Next: ${next.title} · ${formatDate(next.dueDate)}` : "No milestone set yet"}</p>
              </CardLink>
            );
          })}
        </div>
      </Section>

      <div className="wrap grid gap-10 pb-16 lg:grid-cols-2">
        <div>
          <div className="mb-5 flex items-end justify-between">
            <h2 className="display text-3xl">Upcoming milestones</h2>
            <Link href="/organise/milestones" className="text-sm text-signal">All →</Link>
          </div>
          {upcoming.length ? (
            <ol className="relative grid gap-5 border-l border-line pl-6">
              {upcoming.map((m) => (
                <li key={m.id} className="relative">
                  <span className="absolute -left-[1.85rem] top-1.5 size-3 rounded-full ring-4 ring-ink" style={{ background: m.wsAccent ?? "var(--signal)" }} />
                  <p className="font-mono text-xs text-ivory-mute">{formatDate(m.dueDate)}</p>
                  <p className="font-medium">{m.title}</p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-ivory-mute">
                    <StatusBadge status={m.status} />
                    {m.wsTitle}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="No milestones yet" action={<LinkButton href="/organise/milestones">Add one</LinkButton>} />
          )}
        </div>
        <div>
          <div className="mb-5 flex items-end justify-between">
            <h2 className="display text-3xl">Coming up</h2>
            <Link href="/organise/calendar" className="text-sm text-signal">Calendar →</Link>
          </div>
          {events.length ? (
            <ul className="grid gap-3">
              {events.map((e) => (
                <li key={e.id} className="rounded-[var(--radius)] bg-ink-1 p-4 ring-1 ring-inset ring-line">
                  <p className="font-mono text-xs text-signal">{formatDateTime(e.startsAt)}</p>
                  <p className="font-medium">{e.title}</p>
                  {e.location ? <p className="text-xs text-ivory-mute">{e.location}</p> : null}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Calendar is empty" body="Schedule a call or working session." action={<LinkButton href="/organise/calendar">Add event</LinkButton>} />
          )}
        </div>
      </div>
    </>
  );
}
