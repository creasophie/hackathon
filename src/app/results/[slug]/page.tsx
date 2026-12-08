import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, LinkButton, PageHeader, Section, StatusBadge } from "@/components/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import { Discussion } from "@/components/engagement/discussion";
import { ActionForm } from "@/components/programme/action-form";
import { KIND_LABEL, PROJECT_STAGES, canEditProject, getProject, getProjectUpdates } from "@/lib/results";
import { getUpvotes } from "@/lib/engagement";
import { getCurrentUser } from "@/lib/session";
import { formatDate, humanize } from "@/lib/utils";
import { postProjectUpdate } from "../actions";

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getProject(slug);
  if (!data) notFound();
  const { project: p, creator, challenge, theme, conversation } = data;
  const user = await getCurrentUser();
  const [updates, votes, canEdit] = await Promise.all([getProjectUpdates(p.id), getUpvotes("project", [p.id], user?.id), canEditProject(p, user)]);
  const path = `/results/${slug}`;

  return (
    <>
      <PageHeader eyebrow={`Result · ${KIND_LABEL[p.kind]}`} title={p.title} lede={p.tagline}>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <UpvoteButton targetType="project" targetId={p.id} count={votes.counts.get(p.id) ?? 0} upvoted={votes.mine.has(p.id)} signedIn={!!user} path={path} />
          <StatusBadge status={p.stage} />
          {p.repoUrl ? <LinkButton href={p.repoUrl} variant="secondary" size="sm" target="_blank" rel="noopener noreferrer">Code ↗</LinkButton> : null}
          {p.demoUrl ? <LinkButton href={p.demoUrl} size="sm" target="_blank" rel="noopener noreferrer">Demo ↗</LinkButton> : null}
        </div>
        {theme || conversation ? (
          <p className="mt-4 text-sm text-ivory-dim">
            {theme ? <>Theme: <Link href={`/themes/${theme.slug}`} className="text-signal underline">{theme.title}</Link></> : null}
            {theme && conversation ? " · " : null}
            {conversation ? <>Grew from the Lab conversation <Link href={`/lab/${conversation.id}`} className="text-signal underline">{conversation.title}</Link></> : null}
          </p>
        ) : null}
      </PageHeader>
      <Section>
        <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <div className="grid gap-10">
            <p className="prose-wpgp whitespace-pre-line text-lg text-ivory-dim">{p.description}</p>
            <div>
              <h2 className="display mb-4 text-3xl">Progress log</h2>
              {updates.length === 0 ? <p className="text-sm text-ivory-mute">No updates yet.{canEdit ? " Post the first one below." : ""}</p> : (
                <ol className="grid gap-4 border-l border-line pl-5">
                  {updates.map(({ update: u, author }) => (
                    <li key={u.id}>
                      <p className="font-mono text-xs text-ivory-mute">{formatDate(u.createdAt)}{author?.name ? ` · ${author.name}` : ""}</p>
                      <h3 className="mt-1 font-medium">{u.title}</h3>
                      <p className="mt-1 whitespace-pre-line text-sm text-ivory-dim">{u.body}</p>
                    </li>
                  ))}
                </ol>
              )}
              {canEdit ? (
                <Card className="mt-6">
                  <ActionForm action={postProjectUpdate} submitLabel="Post update" pendingLabel="Posting…">
                    <input type="hidden" name="projectId" value={p.id} />
                    <Field label="Title" htmlFor="u-title"><Input id="u-title" name="title" required /></Field>
                    <Field label="What happened?" htmlFor="u-body"><Textarea id="u-body" name="body" required rows={4} /></Field>
                    <Field label="Stage" htmlFor="u-stage">
                      <Select id="u-stage" name="stage" defaultValue={p.stage}>{PROJECT_STAGES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</Select>
                    </Field>
                  </ActionForm>
                </Card>
              ) : null}
            </div>
            <Discussion targetType="project" targetId={p.id} path={path} />
          </div>
          <aside className="grid h-fit gap-4">
            <Card>
              <p className="eyebrow mb-2">Continuation · looking for</p>
              <p className="text-sm">{p.lookingFor ?? "The team hasn't said what it needs yet. Ask in the discussion."}</p>
            </Card>
            <Card className="grid gap-2 text-sm">
              {challenge ? <p><span className="eyebrow mr-2">Challenge</span><Link href={`/programme/challenges/${challenge.slug}`} className="hover:text-signal">{challenge.title}</Link></p> : null}
              {creator ? <p><span className="eyebrow mr-2">Started by</span><Link href={`/people/${creator.handle}`} className="hover:text-signal">{creator.name}</Link></p> : null}
              <p><span className="eyebrow mr-2">Updated</span>{formatDate(p.updatedAt)}</p>
              {p.tags.length ? <div className="flex flex-wrap gap-1.5 pt-1">{p.tags.map((t) => <Badge key={t} tone="muted">{t}</Badge>)}</div> : null}
            </Card>
          </aside>
        </div>
      </Section>
    </>
  );
}
