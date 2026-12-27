import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardLink, EmptyState, LinkButton, PageHeader, Section, StatusBadge, Tabs } from "@/components/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { ActionForm } from "@/components/programme/action-form";
import { KIND_LABEL, PROJECT_KINDS, PROJECT_STAGES, getProjects } from "@/lib/results";
import { getChallenges, getThemes } from "@/lib/programme";
import { getUpvotes } from "@/lib/engagement";
import { getCurrentUser } from "@/lib/session";
import { humanize } from "@/lib/utils";
import type { ProjectKind } from "@/db/schema";
import { createProject } from "./actions";

export const metadata: Metadata = { title: "Results" };

export default async function ResultsPage({ searchParams }: { searchParams: Promise<{ kind?: string; theme?: string }> }) {
  const { kind: rawKind, theme: rawTheme } = await searchParams;
  const kind = PROJECT_KINDS.includes(rawKind as ProjectKind) ? (rawKind as ProjectKind) : undefined;
  const [user, themes, challenges] = await Promise.all([getCurrentUser(), getThemes(), getChallenges()]);
  const theme = themes.find((t) => t.slug === rawTheme);
  const list = await getProjects({ kind, themeId: theme?.id });
  const votes = await getUpvotes("project", list.map((p) => p.id));
  const themeTitle = new Map(themes.map((t) => [t.id, t.title]));
  const qs = (k?: string) => {
    const p = new URLSearchParams();
    if (k) p.set("kind", k);
    if (theme) p.set("theme", theme.slug);
    const s = p.toString();
    return s ? `/results?${s}` : "/results";
  };

  return (
    <>
      <PageHeader sketch="t_dove" sketchWidth={340} sketchClassName="!right-[2%] !top-[calc(22%+6vw)] max-[1300px]:!top-[calc(22%+9vw)]"
        eyebrow="Results"
        title="The projects"
        lede="A growing archive of collective work: projects and prototypes, but also ideas, presentations, documentation and the initiatives that continue afterwards. Everything that comes out of a group belongs here."
        actions={<LinkButton href="#new">Add a result</LinkButton>}
      />
      <div className="wrap grid gap-3 pt-6">
        <Tabs active={qs(kind)} items={[{ href: qs(), label: "Everything" }, ...PROJECT_KINDS.map((k) => ({ href: qs(k), label: KIND_LABEL[k] }))]} />
        {themes.length ? (
          <form action="/results" className="flex flex-wrap items-center gap-2 text-sm">
            {kind ? <input type="hidden" name="kind" value={kind} /> : null}
            <label htmlFor="theme-filter" className="text-ivory-mute">Theme</label>
            <select id="theme-filter" name="theme" defaultValue={theme?.slug ?? ""} className="rounded-[var(--radius-sm)] bg-ink-2 px-3 py-1.5 ring-1 ring-inset ring-line">
              <option value="">All themes</option>
              {themes.map((t) => <option key={t.id} value={t.slug}>{t.title}</option>)}
            </select>
            <button className="rounded-full px-3 py-1.5 ring-1 ring-inset ring-line-strong">Show</button>
            {theme ? <Link href={qs(kind).replace(/[?&]theme=[^&]*/, "")} className="text-signal underline">Clear</Link> : null}
          </form>
        ) : null}
      </div>
      <Section>
        {list.length === 0 ? (
          <EmptyState
            title={kind || theme ? "Nothing here yet" : "The archive starts with the hackathon"}
            body="Groups add what they make: from a first idea to a working prototype. Ideas that come out of a Lab conversation can be turned into a result with one click."
            action={<LinkButton href="#new">Add a result</LinkButton>}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((p) => (
              <CardLink key={p.id} href={`/results/${p.slug}`}>
                <div className="flex items-center justify-between gap-2 text-xs text-ivory-mute">
                  <span>{KIND_LABEL[p.kind]}{p.themeId && themeTitle.get(p.themeId) ? ` · ${themeTitle.get(p.themeId)}` : ""}</span>
                  <span className="font-mono">▲ {votes.counts.get(p.id) ?? 0}</span>
                </div>
                <h3 className="display mt-3 text-2xl group-hover:text-signal">{p.title}</h3>
                <p className="mt-1 text-sm text-ivory-dim">{p.tagline}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusBadge status={p.stage} />
                  {p.conversationId ? <span className="text-xs text-ivory-mute">from the Lab</span> : null}
                </div>
              </CardLink>
            ))}
          </div>
        )}
      </Section>
      <Section id="new" eyebrow="Share your work" title="Add a result">
        <Card className="max-w-2xl">
          {user ? (
            <ActionForm action={createProject} submitLabel="Add result" pendingLabel="Adding…">
              <Field label="Title" htmlFor="pr-title"><Input id="pr-title" name="title" required /></Field>
              <Field label="One line" htmlFor="pr-tag"><Input id="pr-tag" name="tagline" required /></Field>
              <Field label="Description" htmlFor="pr-desc"><Textarea id="pr-desc" name="description" required rows={5} /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Kind" htmlFor="pr-kind">
                  <Select id="pr-kind" name="kind" defaultValue="project">{PROJECT_KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</Select>
                </Field>
                <Field label="Stage" htmlFor="pr-stage">
                  <Select id="pr-stage" name="stage" defaultValue="idea">{PROJECT_STAGES.filter((s) => s !== "archived").map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</Select>
                </Field>
                <Field label="Theme" htmlFor="pr-theme">
                  <Select id="pr-theme" name="themeId" defaultValue={theme?.id ?? ""}>
                    <option value="">None</option>
                    {themes.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                  </Select>
                </Field>
                <Field label="Challenge" htmlFor="pr-ch">
                  <Select id="pr-ch" name="challengeId" defaultValue="">
                    <option value="">None</option>
                    {challenges.map(({ challenge: c }) => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </Select>
                </Field>
                <Field label="Repository or document URL" htmlFor="pr-repo"><Input id="pr-repo" name="repoUrl" type="url" placeholder="https://" /></Field>
                <Field label="Demo URL" htmlFor="pr-demo"><Input id="pr-demo" name="demoUrl" type="url" placeholder="https://" /></Field>
              </div>
              <Field label="Looking for" htmlFor="pr-look" hint="Skills, partners, funding, pilot sites…"><Input id="pr-look" name="lookingFor" /></Field>
              <Field label="Tags" htmlFor="pr-tags" hint="Comma separated"><Input id="pr-tags" name="tags" /></Field>
            </ActionForm>
          ) : (
            <EmptyState title="Sign in to add a result" action={<LinkButton href="/login?next=/results">Sign in</LinkButton>} />
          )}
        </Card>
      </Section>
    </>
  );
}
