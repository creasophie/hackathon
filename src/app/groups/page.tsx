import Link from "next/link";
import { Card, CardLink, EmptyState, PageHeader, Section, StatusBadge, Tabs } from "@/components/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { ActionForm } from "@/components/organise/action-form";
import { pickArtwork } from "@/content/artworks";
import { createGroup } from "./actions";
import { getGroups, getWorkstreams, groupDisciplineMix } from "@/lib/organise";
import { getThemes } from "@/lib/programme";
import { DisciplineMix } from "@/components/people/discipline-mix";
import { getCurrentUser } from "@/lib/session";

export const metadata = { title: "Groups & teams" };

export default async function GroupsPage({ searchParams }: { searchParams: Promise<{ kind?: string; theme?: string }> }) {
  const { kind: k, theme: themeParam } = await searchParams;
  const kind = k === "hackathon_team" ? "hackathon_team" : "working_group";
  const [viewer, all, streams, themes] = await Promise.all([getCurrentUser(), getGroups(), getWorkstreams(), getThemes()]);
  const list = all.filter((g) => g.kind === kind);
  const mix = await groupDisciplineMix(list.map((g) => g.id));
  const themeTitle = new Map(themes.map((t) => [t.id, t.title]));
  const preTheme = themes.find((t) => t.id === themeParam);

  return (
    <>
      <PageHeader
        eyebrow="Groups"
        title="Working groups & teams"
        lede="Working groups carry the organising. Hackathon teams form around challenges. Join one, or start your own."
        art={pickArtwork("groups", "collective")?.src}
      />
      <Section>
        <Tabs
          active={`/groups?kind=${kind}`}
          items={[
            { href: "/groups?kind=working_group", label: "Working groups", count: all.filter((g) => g.kind === "working_group").length },
            { href: "/groups?kind=hackathon_team", label: "Hackathon teams", count: all.filter((g) => g.kind === "hackathon_team").length },
          ]}
        />
        <div className="mt-6">
          {list.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((g) => (
                <CardLink key={g.id} href={`/groups/${g.slug}`} className="grid gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={g.status} />
                    <span className="font-mono text-xs text-ivory-mute">
                      {g.members}
                      {g.maxMembers ? `/${g.maxMembers}` : ""} members
                    </span>
                  </div>
                  <h3 className="display text-2xl">{g.name}</h3>
                  <p className="line-clamp-3 text-sm text-ivory-dim">{g.purpose}</p>
                  {g.lookingFor ? <p className="text-xs text-signal">Looking for: {g.lookingFor}</p> : null}
                  {g.themeId && themeTitle.get(g.themeId) ? <p className="text-xs text-ivory-mute">Theme: {themeTitle.get(g.themeId)}</p> : null}
                  {g.wsTitle ? <p className="text-xs text-ivory-mute">{g.wsTitle}</p> : null}
                  <DisciplineMix mix={mix.get(g.id)} compact aiHint={g.kind === "hackathon_team"} />
                </CardLink>
              ))}
            </div>
          ) : (
            <EmptyState
              title={kind === "hackathon_team" ? "No teams formed yet" : "No working groups yet"}
              body="Be the first: start one below and invite others in."
              action={<a href="#new" className="text-signal underline">Start one</a>}
            />
          )}
        </div>
      </Section>
      <Section id="new" title="Start a group" className="max-w-3xl">
        {viewer ? (
          <Card>
            <ActionForm action={createGroup} submitLabel="Start group" pendingLabel="Starting…">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name" htmlFor="g-name">
                  <Input id="g-name" name="name" required minLength={3} />
                </Field>
                <Field label="Kind" htmlFor="g-kind">
                  <Select id="g-kind" name="kind" defaultValue={kind}>
                    <option value="working_group">Working group</option>
                    <option value="hackathon_team">Hackathon team</option>
                  </Select>
                </Field>
              </div>
              <Field label="Purpose" htmlFor="g-purpose" hint="One or two sentences: why does this group exist?">
                <Textarea id="g-purpose" name="purpose" rows={2} required minLength={10} />
              </Field>
              <Field label="Theme (optional)" htmlFor="g-theme" hint="Continue with a theme together with the expert who brought it.">
                <Select id="g-theme" name="themeId" defaultValue={preTheme?.id ?? ""}>
                  <option value="">None</option>
                  {themes.map((t) => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Looking for" htmlFor="g-looking">
                <Input id="g-looking" name="lookingFor" placeholder="e.g. a designer, someone with event-production experience" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Workstream" htmlFor="g-ws">
                  <Select id="g-ws" name="workstreamId" defaultValue="">
                    <option value="">None</option>
                    {streams.map((w) => (
                      <option key={w.id} value={w.id}>{w.title}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Max members" htmlFor="g-max">
                  <Input id="g-max" name="maxMembers" type="number" min={1} />
                </Field>
              </div>
              <Field label="Description" htmlFor="g-desc">
                <Textarea id="g-desc" name="description" rows={3} />
              </Field>
            </ActionForm>
          </Card>
        ) : (
          <EmptyState title="Gather your people" body="Sign in to start a working group or team." action={<Link href="/login?next=/groups" className="text-signal underline">Sign in</Link>} />
        )}
      </Section>
    </>
  );
}
