import type { Metadata } from "next";
import Link from "next/link";
import { Card, EmptyState, LinkButton, PageHeader, Section } from "@/components/ui";
import { ThemeCard } from "@/components/themes/theme-card";
import { IdeaCloud, type CloudIdea } from "@/components/themes/idea-cloud";
import { SuggestThemeForm } from "@/components/themes/forms";
import { getThemeExperts, getThemesWithSubmitter } from "@/lib/programme";
import { getUpvotes } from "@/lib/engagement";
import { getCurrentUser, isSteward } from "@/lib/session";
import { DISCIPLINE_COLOR, DISCIPLINES, normalizeDiscipline } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Themes" };

export default async function ThemesPage({ searchParams }: { searchParams: Promise<{ field?: string; parent?: string; view?: string }> }) {
  const { field: rawField, parent, view } = await searchParams;
  const cloud = view === "cloud";
  const field = rawField && (DISCIPLINES as readonly string[]).includes(rawField) ? rawField : undefined;
  const [user, rows] = await Promise.all([getCurrentUser(), getThemesWithSubmitter()]);
  const ids = rows.map((r) => r.theme.id);
  const [votes, experts] = await Promise.all([getUpvotes("theme", ids, user?.id), getThemeExperts(ids)]);
  const byId = new Map(rows.map((r) => [r.theme.id, r.theme]));
  const subCount = (id: string) => rows.filter((r) => r.theme.parentId === id && r.theme.status !== "archived").length;
  const inField = (r: (typeof rows)[number]) => !field || (r.theme.discipline && normalizeDiscipline(r.theme.discipline) === field);
  const byVotes = (a: (typeof rows)[number], b: (typeof rows)[number]) => (votes.counts.get(b.theme.id) ?? 0) - (votes.counts.get(a.theme.id) ?? 0);

  const selected = rows.filter((r) => r.theme.status === "adopted" && inField(r)).sort(byVotes);
  const review = rows.filter((r) => r.theme.status === "proposed" && inField(r)).sort(byVotes);
  const parked = rows.filter((r) => r.theme.status === "archived" && inField(r));
  const mainThemes = rows.filter((r) => !r.theme.parentId && r.theme.status !== "archived").map((r) => ({ id: r.theme.id, title: r.theme.title }));

  const ideas: CloudIdea[] = rows
    .filter((r) => r.theme.status !== "archived")
    .map((r) => ({
      id: r.theme.id,
      slug: r.theme.slug,
      title: r.theme.title,
      text: [r.theme.tagline, r.theme.description, r.theme.expertise].filter(Boolean).join(" "),
      field: r.theme.discipline ? normalizeDiscipline(r.theme.discipline) : null,
      submitter: r.submitter?.name ?? null,
      experts: (experts.get(r.theme.id) ?? []).map((e) => e.name),
      votes: votes.counts.get(r.theme.id) ?? 0,
      selected: r.theme.status === "adopted",
      sub: !!r.theme.parentId,
    }));
  const views = [
    { href: field ? `/themes?field=${encodeURIComponent(field)}` : "/themes", label: "List", on: !cloud },
    { href: "/themes?view=cloud", label: "Cloud", on: cloud },
  ];

  const card = (r: (typeof rows)[number], showVote = true) => (
    <ThemeCard
      key={r.theme.id}
      theme={r.theme}
      votes={votes.counts.get(r.theme.id) ?? 0}
      upvoted={votes.mine.has(r.theme.id)}
      signedIn={!!user}
      submitter={r.submitter?.name}
      parentTitle={r.theme.parentId ? byId.get(r.theme.parentId)?.title : null}
      subCount={subCount(r.theme.id)}
      experts={(experts.get(r.theme.id) ?? []).map((e) => e.name)}
      showVote={showVote}
    />
  );

  return (
    <>
      <PageHeader sketch="globe" sketchWidth={320} sketchClassName="sk-fly right-[14%]! top-[47%]!"
        eyebrow="Themes & challenges"
        title="What should we work on?"
        lede="Real problems and promising directions, shared by the community. You don't have to join the hackathon to contribute: one or two sentences is enough. The organisers review, group and select themes for the day."
        actions={<LinkButton href="#suggest">Share a theme or problem</LinkButton>}
      />

      <div className="wrap flex flex-wrap items-start gap-3 pt-8">
        <div role="group" aria-label="View" className="inline-flex rounded-full p-0.5 ring-1 ring-inset ring-line">
          {views.map((v) => (
            <Link key={v.label} href={v.href} aria-current={v.on ? "page" : undefined} className={cn("rounded-full px-3 py-1 text-sm", v.on ? "bg-ivory text-ink" : "text-ivory-dim hover:text-ivory")}>
              {v.label}
            </Link>
          ))}
        </div>
        {cloud ? null : (
          <nav aria-label="Filter by field" className="flex w-full flex-wrap gap-1.5 sm:w-auto sm:flex-1">
            <Link href="/themes" className={cn("rounded-full px-3 py-1 text-sm ring-1 ring-inset", !field ? "bg-ivory text-ink ring-ivory" : "ring-line hover:ring-line-strong")}>
              All fields
            </Link>
            {DISCIPLINES.map((d) => (
              <Link
                key={d}
                href={field === d ? "/themes" : `/themes?field=${encodeURIComponent(d)}`}
                aria-current={field === d ? "page" : undefined}
                className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm ring-1 ring-inset", field === d ? "bg-ivory text-ink ring-ivory" : "ring-line hover:ring-line-strong")}
              >
                <span aria-hidden className="size-2 rounded-full" style={{ background: DISCIPLINE_COLOR[d].light }} />
                {d}
              </Link>
            ))}
          </nav>
        )}
      </div>

      {cloud ? (
        <Section>
          {ideas.length ? (
            <IdeaCloud ideas={ideas} />
          ) : (
            <EmptyState title="Nothing shared yet" body="Be the first: what problem should people with your background work on?" action={<LinkButton href="#suggest">Share a theme</LinkButton>} />
          )}
        </Section>
      ) : (
        <>
          <Section eyebrow={`${selected.length} selected`} title="Selected for the hackathon">
            {selected.length ? (
              <div className="grid gap-3 md:grid-cols-2">{selected.map((r) => card(r, false))}</div>
            ) : (
              <EmptyState title="No themes selected yet" body="The organisers select themes from what the community shares below. Support the ones you care about." />
            )}
          </Section>

          <Section title="Shared by the community">
            {review.length ? (
              <div className="grid gap-3 md:grid-cols-2">{review.map((r) => card(r))}</div>
            ) : (
              <EmptyState title={field ? "Nothing in this field yet" : "Nothing shared yet"} body="Be the first: what problem should people with your background work on?" action={<LinkButton href="#suggest">Share a theme</LinkButton>} />
            )}
          </Section>
        </>
      )}

      <Section id="suggest" eyebrow="Your knowledge" title="Share a theme or problem">
        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <Card>
            {user ? (
              <SuggestThemeForm parents={mainThemes} defaultParent={parent} canShowName={user.showName} defaultCredit={user.creditIdeas} />
            ) : (
              <EmptyState
                title="For invited members"
                body="Sign in to share a theme. Not invited yet? Ask someone in the community, or one of the organisers."
                action={<LinkButton href="/login?next=/themes%23suggest">Sign in</LinkButton>}
              />
            )}
          </Card>
          <div className="grid content-start gap-3 text-sm text-ivory-dim">
            <p className="font-medium text-ivory">What makes a good contribution?</p>
            <p>A real problem you run into, an opportunity nobody is using, or a question you can&apos;t answer alone. It doesn&apos;t need to be finished.</p>
            {isSteward(user) ? <p className="text-signal">As a steward you review each one on its page.</p> : null}
          </div>
        </div>
      </Section>

      {parked.length ? (
        <Section>
          <details>
            <summary className="cursor-pointer text-sm text-ivory-dim hover:text-ivory">{parked.length} parked for now</summary>
            <div className="mt-4 grid gap-3 md:grid-cols-2">{parked.map((r) => card(r))}</div>
          </details>
        </Section>
      ) : null}
    </>
  );
}
