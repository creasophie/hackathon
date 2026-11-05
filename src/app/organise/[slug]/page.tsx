import Link from "next/link";
import { notFound } from "next/navigation";
import { CardLink, EmptyState, LinkButton, PageHeader, Progress, Section, StatusBadge } from "@/components/ui";
import { Kanban, TaskForm } from "@/components/organise/tasks";
import { pickArtwork } from "@/content/artworks";
import { getDocuments, getGroups, getMilestones, getTasks, getWorkstream } from "@/lib/organise";
import { getCurrentUser } from "@/lib/session";
import { formatDate, humanize, timeAgo } from "@/lib/utils";

export default async function WorkstreamPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ws = await getWorkstream(slug);
  if (!ws) notFound();
  const path = `/organise/${slug}`;
  const [viewer, tasks, milestones, groups, docs] = await Promise.all([
    getCurrentUser(),
    getTasks({ workstreamId: ws.id }),
    getMilestones(ws.id),
    getGroups({ workstreamId: ws.id }),
    getDocuments(ws.id),
  ]);
  const done = tasks.filter((t) => t.status === "done").length;

  return (
    <>
      <PageHeader
        eyebrow="Workstream"
        title={ws.title}
        lede={ws.description ?? ws.summary}
        art={pickArtwork(`organise-${slug}`, "collective")?.src}
      >
        <div className="mt-8 max-w-md">
          <div className="mb-1.5 flex justify-between font-mono text-xs text-ivory-mute">
            <span>progress</span>
            <span>
              {done}/{tasks.length} tasks done
            </span>
          </div>
          <Progress value={tasks.length ? done / tasks.length : 0} color={ws.accent} />
        </div>
      </PageHeader>

      <Section title="Board" eyebrow="Tasks">
        {tasks.length ? <Kanban tasks={tasks} viewer={viewer} path={path} /> : <EmptyState title="No tasks yet" body="Break this workstream into the first concrete steps." />}
      </Section>

      <div className="wrap grid gap-10 pb-10 lg:grid-cols-[1.2fr_1fr]">
        <TaskForm viewer={viewer} path={path} workstreamId={ws.id} milestones={milestones} />
        <div>
          <h2 className="display mb-4 text-3xl">Milestones</h2>
          {milestones.length ? (
            <ul className="grid gap-3">
              {milestones.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 rounded-[var(--radius)] bg-ink-1 p-4 ring-1 ring-inset ring-line">
                  <div>
                    <p className="font-mono text-xs text-ivory-mute">{formatDate(m.dueDate)}</p>
                    <p className="font-medium">{m.title}</p>
                  </div>
                  <StatusBadge status={m.status} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No milestones" action={<LinkButton href="/organise/milestones" size="sm">Add milestone</LinkButton>} />
          )}
        </div>
      </div>

      <Section title="Working groups" eyebrow="People on this" actions={<LinkButton href="/groups" variant="secondary" size="sm">All groups</LinkButton>}>
        {groups.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((g) => (
              <CardLink key={g.id} href={`/groups/${g.slug}`} className="grid gap-2">
                <div className="flex items-center gap-2">
                  <StatusBadge status={g.status} />
                  <span className="font-mono text-xs text-ivory-mute">{g.members} members</span>
                </div>
                <h3 className="display text-2xl">{g.name}</h3>
                <p className="line-clamp-2 text-sm text-ivory-dim">{g.purpose}</p>
              </CardLink>
            ))}
          </div>
        ) : (
          <EmptyState title="No working group yet" body="Start one and invite people to carry this stream." action={<LinkButton href="/groups#new">Start a group</LinkButton>} />
        )}
      </Section>

      <Section title="Docs" eyebrow="Shared knowledge" actions={<LinkButton href="/docs" variant="secondary" size="sm">All docs</LinkButton>}>
        {docs.length ? (
          <ul className="grid gap-2">
            {docs.map((d) => (
              <li key={d.id}>
                <Link href={`/docs/${d.slug}`} className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] bg-ink-1 p-4 ring-1 ring-inset ring-line hover:bg-ink-2">
                  <span className="font-medium">{d.title}</span>
                  <span className="font-mono text-xs text-ivory-mute">
                    {humanize(d.kind)} · {timeAgo(d.updatedAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No docs in this stream" action={<LinkButton href="/docs#new">Write one</LinkButton>} />
        )}
      </Section>
    </>
  );
}
