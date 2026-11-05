import { pickArtwork } from "@/content/artworks";
import { Badge, Card, CardLink, EmptyState, LinkButton, PageHeader, Section, StatusBadge, Tabs } from "@/components/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { ActionForm } from "@/components/programme/action-form";
import { PROJECT_STAGES, getProjects } from "@/lib/results";
import { getChallenges } from "@/lib/programme";
import { getUpvotes } from "@/lib/engagement";
import { getCurrentUser } from "@/lib/session";
import { humanize } from "@/lib/utils";
import type { ProjectStage } from "@/db/schema";
import { createProject } from "./actions";

export const metadata = { title: "Results" };

export default async function ResultsPage({ searchParams }: { searchParams: Promise<{ stage?: string }> }) {
  const { stage: raw } = await searchParams;
  const stage = PROJECT_STAGES.includes(raw as ProjectStage) ? (raw as ProjectStage) : undefined;
  const [user, list, challenges] = await Promise.all([getCurrentUser(), getProjects(stage), getChallenges()]);
  const votes = await getUpvotes("project", list.map((p) => p.id));

  return (
    <>
      <PageHeader
        eyebrow="Results · projects that keep living"
        title="What comes out of it"
        lede="Projects will appear here as teams form; early prototypes welcome. After the hackathon this is where work continues, finds partners and documents its progress."
        art={pickArtwork("results", "future")?.src}
        actions={<LinkButton href="#new">Add a project</LinkButton>}
      />
      <div className="wrap pt-6">
        <Tabs
          active={stage ? `/results?stage=${stage}` : "/results"}
          items={[{ href: "/results", label: "All" }, ...PROJECT_STAGES.map((s) => ({ href: `/results?stage=${s}`, label: humanize(s) }))]}
        />
      </div>
      <Section>
        {list.length === 0 ? (
          <EmptyState
            title={stage ? `No ${humanize(stage).toLowerCase()} projects yet` : "No projects yet"}
            body="Teams are still forming around challenges. Have an early idea or prototype? Put it here so others can join."
            action={<LinkButton href="#new">Add a project</LinkButton>}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((p) => (
              <CardLink key={p.id} href={`/results/${p.slug}`}>
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={p.stage} />
                  <span className="font-mono text-xs text-ivory-mute">▲ {votes.counts.get(p.id) ?? 0}</span>
                </div>
                <h3 className="display mt-3 text-2xl group-hover:text-signal">{p.title}</h3>
                <p className="mt-1 text-sm text-ivory-dim">{p.tagline}</p>
                {p.tags.length ? <div className="mt-3 flex flex-wrap gap-1.5">{p.tags.slice(0, 4).map((t) => <Badge key={t} tone="muted">{t}</Badge>)}</div> : null}
              </CardLink>
            ))}
          </div>
        )}
      </Section>
      <Section id="new" eyebrow="Share your work" title="Add a project">
        <Card className="max-w-2xl">
          {user ? (
            <ActionForm action={createProject} submitLabel="Create project" pendingLabel="Creating…">
              <Field label="Title" htmlFor="pr-title"><Input id="pr-title" name="title" required /></Field>
              <Field label="Tagline" htmlFor="pr-tag"><Input id="pr-tag" name="tagline" required /></Field>
              <Field label="Description" htmlFor="pr-desc"><Textarea id="pr-desc" name="description" required rows={5} /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Stage" htmlFor="pr-stage">
                  <Select id="pr-stage" name="stage" defaultValue="idea">{PROJECT_STAGES.filter((s) => s !== "archived").map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</Select>
                </Field>
                <Field label="Challenge" htmlFor="pr-ch">
                  <Select id="pr-ch" name="challengeId" defaultValue="">
                    <option value="">None</option>
                    {challenges.map(({ challenge: c }) => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </Select>
                </Field>
                <Field label="Repository URL" htmlFor="pr-repo"><Input id="pr-repo" name="repoUrl" type="url" placeholder="https://" /></Field>
                <Field label="Demo URL" htmlFor="pr-demo"><Input id="pr-demo" name="demoUrl" type="url" placeholder="https://" /></Field>
              </div>
              <Field label="Looking for" htmlFor="pr-look" hint="Skills, partners, funding, pilot sites…"><Input id="pr-look" name="lookingFor" /></Field>
              <Field label="Tags" htmlFor="pr-tags" hint="Comma separated"><Input id="pr-tags" name="tags" /></Field>
            </ActionForm>
          ) : (
            <EmptyState title="Sign in to add a project" action={<LinkButton href="/login?next=/results">Sign in</LinkButton>} />
          )}
        </Card>
      </Section>
    </>
  );
}
