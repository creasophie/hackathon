import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, Badge, Card, EmptyState, PageHeader, Section, StatusBadge } from "@/components/ui";
import { SubmitButton } from "@/components/ui/form";
import { Discussion } from "@/components/engagement/discussion";
import { TaskCard, TaskForm } from "@/components/organise/tasks";
import { joinGroup, leaveGroup } from "../actions";
import { getGroup, getMilestones, getTasks, groupDisciplineMix } from "@/lib/organise";
import { DisciplineMix } from "@/components/people/discipline-mix";
import { getCurrentUser } from "@/lib/session";
import { humanize } from "@/lib/utils";

export default async function GroupPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const group = await getGroup(slug);
  if (!group) notFound();
  const path = `/groups/${slug}`;
  const [viewer, tasks, milestones, mix] = await Promise.all([getCurrentUser(), getTasks({ groupId: group.id }), getMilestones(group.workstreamId ?? undefined), groupDisciplineMix([group.id])]);
  const isMember = !!viewer && group.members.some((m) => m.id === viewer.id);
  const full = !!group.maxMembers && group.members.length >= group.maxMembers;

  return (
    <>
      <PageHeader eyebrow={humanize(group.kind)} title={group.name} lede={group.purpose}>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <StatusBadge status={group.status} />
          {group.workstream ? (
            <Link href={`/organise/${group.workstream.slug}`} className="text-sm text-ivory-dim hover:text-ivory">
              {group.workstream.title} →
            </Link>
          ) : null}
          {viewer ? (
            isMember ? (
              <form action={leaveGroup}>
                <input type="hidden" name="id" value={group.id} />
                <SubmitButton variant="secondary" size="sm" pendingLabel="Leaving…">Leave group</SubmitButton>
              </form>
            ) : group.status !== "closed" && !full ? (
              <form action={joinGroup}>
                <input type="hidden" name="id" value={group.id} />
                <SubmitButton size="sm" pendingLabel="Joining…">Join group</SubmitButton>
              </form>
            ) : (
              <Badge tone="muted">{full ? "Full" : "Closed"}</Badge>
            )
          ) : (
            <Link href={`/login?next=${encodeURIComponent(path)}`} className="text-sm text-signal underline">Sign in to join</Link>
          )}
        </div>
      </PageHeader>

      <div className="wrap grid gap-10 py-12 lg:grid-cols-[2fr_1fr]">
        <div className="grid content-start gap-8">
          {group.description ? <p className="whitespace-pre-line text-ivory-dim">{group.description}</p> : null}
          {group.lookingFor ? (
            <Card className="ring-signal/40">
              <p className="eyebrow mb-1 text-signal">Looking for</p>
              <p>{group.lookingFor}</p>
            </Card>
          ) : null}
          <div>
            <h2 className="display mb-4 text-3xl">Group tasks</h2>
            {tasks.length ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {tasks.map((t) => (
                  <TaskCard key={t.id} task={t} viewer={viewer} path={path} showStream />
                ))}
              </div>
            ) : (
              <EmptyState title="No tasks yet" body="Add what this group is working on." />
            )}
          </div>
          {viewer ? <TaskForm viewer={viewer} path={path} groupId={group.id} workstreamId={group.workstreamId ?? undefined} milestones={milestones} /> : null}
        </div>
        <aside>
          <h2 className="eyebrow mb-3">
            Members · {group.members.length}
            {group.maxMembers ? `/${group.maxMembers}` : ""}
          </h2>
          {group.members.length ? (
            <ul className="grid gap-3">
              {group.members.map((m) => (
                <li key={m.id} className="flex items-center gap-3">
                  <Avatar seed={m.id} name={m.name} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {m.name} {m.role === "lead" ? <Badge tone="signal">lead</Badge> : null}
                    </p>
                    {m.headline ? <p className="truncate text-xs text-ivory-mute">{m.headline}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ivory-mute">No members yet. Be the first to join.</p>
          )}
          <div className="mt-5">
            <DisciplineMix mix={mix.get(group.id)} aiHint={group.kind === "hackathon_team"} />
          </div>
        </aside>
      </div>
      <Section>
        <Discussion targetType="group" targetId={group.id} path={path} />
      </Section>
    </>
  );
}
