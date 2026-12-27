import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, CardLink, EmptyState, LinkButton, PageHeader, Section, StatusBadge } from "@/components/ui";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import { Discussion } from "@/components/engagement/discussion";
import { CurateThemeForm, SuggestThemeForm } from "@/components/themes/forms";
import { getChallenges, getSpeakers, getTheme, getThemeById, getThemeConnections, getThemes } from "@/lib/programme";
import { getUpvotes } from "@/lib/engagement";
import { getCurrentUser, isSteward } from "@/lib/session";
import { getPersonById } from "@/lib/people";
import { DISCIPLINE_COLOR, STAGE_INFO, normalizeDiscipline } from "@/lib/taxonomy";
import { humanize } from "@/lib/utils";
import { setThemeExpert } from "@/app/programme/actions";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getTheme((await params).slug);
  return { title: t?.title ?? "Theme" };
}

const STATUS_LABEL: Record<string, string> = { proposed: "Under review", adopted: "Selected for the hackathon", archived: "Parked" };

export default async function ThemePage({ params }: Props) {
  const { slug } = await params;
  const theme = await getTheme(slug);
  if (!theme) notFound();
  const [user, links, challenges, parent, submitter, allThemes] = await Promise.all([
    getCurrentUser(),
    getThemeConnections(theme.id),
    getChallenges({ themeId: theme.id }),
    theme.parentId ? getThemeById(theme.parentId) : null,
    theme.proposedById ? getPersonById(theme.proposedById) : null,
    getThemes({ includeArchived: false }),
  ]);
  const votes = await getUpvotes("theme", [theme.id], user?.id);
  const steward = isSteward(user);
  const speakers = steward ? await getSpeakers() : [];
  const field = theme.discipline ? normalizeDiscipline(theme.discipline) : null;
  const path = `/themes/${slug}`;
  const mainThemes = allThemes.filter((t) => !t.parentId).map((t) => ({ id: t.id, title: t.title }));
  const linked = new Set(links.experts.map((e) => e.id));

  return (
    <>
      <PageHeader
        eyebrow={parent ? `Subtheme of ${parent.title}` : "Theme"}
        title={theme.title}
        lede={theme.tagline ?? undefined}
        actions={
          <>
            <UpvoteButton targetType="theme" targetId={theme.id} count={votes.counts.get(theme.id) ?? 0} upvoted={votes.mine.has(theme.id)} signedIn={!!user} path={path} />
            {!theme.parentId ? <LinkButton href={`/themes?parent=${theme.id}#suggest`} variant="secondary">Add a subtheme</LinkButton> : null}
            <LinkButton href={`/lab/new?theme=${theme.id}`} variant="secondary">Start a conversation</LinkButton>
          </>
        }
      >
        <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
          <Badge tone={theme.status === "adopted" ? "lime" : theme.status === "archived" ? "muted" : "violet"}>{STATUS_LABEL[theme.status]}</Badge>
          {field ? (
            <Link href={`/themes?field=${encodeURIComponent(field)}`} className="inline-flex items-center gap-1.5 text-ivory-dim hover:text-ivory">
              <span aria-hidden className="size-2.5 rounded-full" style={{ background: DISCIPLINE_COLOR[field].light }} />
              {field}
            </Link>
          ) : null}
          {submitter && submitter.showName && theme.creditName ? (
            <span className="text-ivory-mute">
              shared by {submitter.handle ? <Link href={`/people/${submitter.handle}`} className="underline hover:text-ivory">{submitter.name}</Link> : submitter.name}
            </span>
          ) : null}
          {parent ? <Link href={`/themes/${parent.slug}`} className="text-signal underline">← {parent.title}</Link> : null}
        </div>
      </PageHeader>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[2fr_1fr]">
          <div className="grid content-start gap-10">
            <div className="grid gap-4">
              <p className="whitespace-pre-line text-lg leading-relaxed text-ivory-dim">{theme.description}</p>
              {theme.expertise ? (
                <p className="text-sm"><span className="eyebrow mr-2">Expertise</span>{theme.expertise}</p>
              ) : null}
              {theme.curatorNote ? (
                <div className="rounded-[var(--radius-sm)] bg-signal/8 px-4 py-3 text-sm ring-1 ring-inset ring-signal/25">
                  <p className="eyebrow mb-1">Note from the organisers</p>
                  <p className="whitespace-pre-line">{theme.curatorNote}</p>
                </div>
              ) : null}
            </div>

            {!theme.parentId ? (
              <div>
                <h2 className="display mb-4 text-2xl">Subthemes & challenges</h2>
                {links.subthemes.length || challenges.length ? (
                  <div className="grid gap-3">
                    {links.subthemes.map((t) => (
                      <CardLink key={t.id} href={`/themes/${t.slug}`}>
                        <p className="text-xs text-ivory-mute">{t.status === "adopted" ? "Selected subtheme" : "Subtheme · under review"}</p>
                        <h3 className="mt-1 font-medium group-hover:text-signal">{t.title}</h3>
                        <p className="mt-1 line-clamp-2 text-sm text-ivory-dim">{t.tagline ?? t.description}</p>
                      </CardLink>
                    ))}
                    {challenges.map(({ challenge: c }) => (
                      <CardLink key={c.id} href={`/programme/challenges/${c.slug}`}>
                        <p className="text-xs text-ivory-mute">Challenge · {humanize(c.status)}</p>
                        <h3 className="mt-1 font-medium group-hover:text-signal">{c.title}</h3>
                        <p className="mt-1 text-sm text-ivory-dim">{c.question}</p>
                      </CardLink>
                    ))}
                  </div>
                ) : (
                  <EmptyState title="No subthemes yet" body="Experts and members can break this theme into concrete subthemes or problems." action={<LinkButton href={`/themes?parent=${theme.id}#suggest`}>Add a subtheme</LinkButton>} />
                )}
              </div>
            ) : null}

            <div>
              <h2 className="display mb-4 text-2xl">Work on this theme</h2>
              {links.teams.length || links.talks.length || links.results.length ? (
                <ul className="grid gap-2 text-sm">
                  {links.teams.map((g) => (
                    <li key={g.id}><span className="eyebrow mr-2">Group</span><Link href={`/groups/${g.slug}`} className="hover:text-signal">{g.name}</Link></li>
                  ))}
                  {links.talks.map((c) => (
                    <li key={c.id}><span className="eyebrow mr-2">Lab · {STAGE_INFO[c.stage].label}</span><Link href={`/lab/${c.id}`} className="hover:text-signal">{c.title}</Link></li>
                  ))}
                  {links.results.map((r) => (
                    <li key={r.id}><span className="eyebrow mr-2">Result · {r.kind}</span><Link href={`/results/${r.slug}`} className="hover:text-signal">{r.title}</Link></li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ivory-mute">No group has started on this yet. Groups record their conversations in the <Link href="/lab" className="text-signal underline">Lab</Link>.</p>
              )}
              <div className="mt-4 grid gap-2 rounded-[var(--radius-sm)] bg-ink-1 p-4 ring-1 ring-inset ring-line">
                <p className="text-sm text-ivory-dim">
                  Does this theme speak to you? Start a small group and take it further
                  {links.experts.length ? <>, together with {links.experts.map((e) => e.name).join(" and ")}</> : null}.
                  Experts on this theme can join the group.
                </p>
                <div><LinkButton href={`/groups?kind=working_group&theme=${theme.id}#new`} size="sm">Continue with this theme</LinkButton></div>
              </div>
            </div>

            <Discussion targetType="theme" targetId={theme.id} path={path} />
          </div>

          <div className="grid content-start gap-4">
            <Card>
              <p className="eyebrow mb-3">Experts on this theme</p>
              {links.experts.length ? (
                <ul className="grid gap-3">
                  {links.experts.map((e) => (
                    <li key={e.id} className="flex items-start justify-between gap-2">
                      <div>
                        <Link href={`/experts/${e.id}`} className="font-medium hover:text-signal">{e.name}</Link>
                        <p className="text-xs text-ivory-mute">{e.expertise}</p>
                      </div>
                      {steward ? (
                        <form action={setThemeExpert}>
                          <input type="hidden" name="themeId" value={theme.id} />
                          <input type="hidden" name="speakerId" value={e.id} />
                          <input type="hidden" name="intent" value="unlink" />
                          <button type="submit" className="text-xs text-ivory-mute underline hover:text-danger">Unlink</button>
                        </form>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ivory-mute">No expert linked yet. <Link href="/experts" className="text-signal underline">Know someone?</Link></p>
              )}
              {steward && speakers.some((s) => !linked.has(s.speaker.id)) ? (
                <form action={setThemeExpert} className="mt-4 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="themeId" value={theme.id} />
                  <input type="hidden" name="intent" value="link" />
                  <label className="sr-only" htmlFor="link-expert">Expert</label>
                  <select id="link-expert" name="speakerId" className="min-w-0 flex-1 rounded-[var(--radius-sm)] bg-ink-2 px-2 py-1.5 text-sm ring-1 ring-inset ring-line">
                    {speakers.filter((s) => !linked.has(s.speaker.id)).map((s) => <option key={s.speaker.id} value={s.speaker.id}>{s.speaker.name}</option>)}
                  </select>
                  <button type="submit" className="rounded-full bg-ivory/8 px-3 py-1.5 text-sm ring-1 ring-inset ring-line-strong">Link expert</button>
                </form>
              ) : null}
            </Card>
            {steward ? (
              <Card>
                <p className="eyebrow mb-3">Steward review</p>
                <CurateThemeForm theme={theme} parents={mainThemes} />
              </Card>
            ) : (
              <Card>
                <p className="eyebrow mb-2">Status</p>
                <StatusBadge status={theme.status} label={STATUS_LABEL[theme.status]} />
                <p className="mt-2 text-sm text-ivory-dim">Support it with the arrow above, or discuss it below. The organisers review every submission.</p>
              </Card>
            )}
            {user && !theme.parentId ? (
              <details className="rounded-[var(--radius)] bg-ink-1 p-5 ring-1 ring-inset ring-line">
                <summary className="cursor-pointer text-sm font-medium">Add a subtheme here</summary>
                <div className="mt-4">
                  <SuggestThemeForm parents={mainThemes} defaultParent={theme.id} canShowName={user.showName} defaultCredit={user.creditIdeas} />
                </div>
              </details>
            ) : null}
          </div>
        </div>
      </Section>
    </>
  );
}
