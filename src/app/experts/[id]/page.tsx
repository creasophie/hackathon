import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, Card, LinkButton, PageHeader, Section } from "@/components/ui";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import { Discussion } from "@/components/engagement/discussion";
import { EditExpertForm } from "@/components/experts/forms";
import { SPEAKER_STATUSES, getExpertThemes, getSpeaker, getThemes } from "@/lib/programme";
import { getPersonById, groupsForUser, themesByUser } from "@/lib/people";
import { getUpvotes } from "@/lib/engagement";
import { getCurrentUser, isSteward } from "@/lib/session";
import { humanize } from "@/lib/utils";
import { setSpeakerStatus, setThemeExpert } from "@/app/programme/actions";

type Props = { params: Promise<{ id: string }> };

const UUID = /^[0-9a-f-]{36}$/i;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const row = UUID.test(id) ? await getSpeaker(id) : null;
  return { title: row?.speaker.name ?? "Expert" };
}

export default async function ExpertPage({ params }: Props) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const row = await getSpeaker(id);
  if (!row) notFound();
  const s = row.speaker;
  const [user, linkedThemes, allThemes, member] = await Promise.all([getCurrentUser(), getExpertThemes(s.id), getThemes(), s.userId ? getPersonById(s.userId) : null]);
  const [votes, groups, shared] = await Promise.all([
    getUpvotes("speaker", [s.id], user?.id),
    s.userId ? groupsForUser(s.userId) : [],
    s.userId ? themesByUser(s.userId) : [],
  ]);
  const canEdit = !!user && (isSteward(user) || s.userId === user.id);
  const linkedIds = new Set(linkedThemes.map((t) => t.id));
  const path = `/experts/${s.id}`;

  return (
    <>
      <PageHeader
        eyebrow={`Expert · ${humanize(s.status)}`}
        title={s.name}
        lede={[s.expertise, s.affiliation].filter(Boolean).join(" · ")}
        actions={
          <>
            <UpvoteButton targetType="speaker" targetId={s.id} count={votes.counts.get(s.id) ?? 0} upvoted={votes.mine.has(s.id)} signedIn={!!user} path={path} />
            {member ? <LinkButton href={`/people/${member.handle}`} variant="secondary">Community profile</LinkButton> : null}
            {s.link ? <a href={s.link} target="_blank" rel="noopener noreferrer" className="self-center text-sm text-signal underline">Website ↗</a> : null}
          </>
        }
      />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[2fr_1fr]">
          <div className="grid content-start gap-8">
            {s.talkTitle ? (
              <div>
                <p className="eyebrow mb-2">Three-minute opening</p>
                <p className="display text-3xl">{s.talkTitle}</p>
              </div>
            ) : null}
            {s.context ? (
              <div>
                <p className="eyebrow mb-2">Context for the groups</p>
                <p className="whitespace-pre-line leading-relaxed text-ivory-dim">{s.context}</p>
              </div>
            ) : null}
            {s.why ? (
              <div>
                <p className="eyebrow mb-2">Why {row.suggestedBy?.name ? `${row.suggestedBy.name} suggested them` : "this expert"}</p>
                <p className="whitespace-pre-line text-ivory-dim">{s.why}</p>
              </div>
            ) : null}
            <div>
              <h2 className="display mb-3 text-2xl">Themes</h2>
              {linkedThemes.length ? (
                <ul className="grid gap-2">
                  {linkedThemes.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 rounded-[var(--radius-sm)] bg-ink-1 px-4 py-3 ring-1 ring-inset ring-line">
                      <Link href={`/themes/${t.slug}`} className="hover:text-signal">{t.title}</Link>
                      {canEdit ? (
                        <form action={setThemeExpert}>
                          <input type="hidden" name="themeId" value={t.id} />
                          <input type="hidden" name="speakerId" value={s.id} />
                          <input type="hidden" name="intent" value="unlink" />
                          <button type="submit" className="text-xs text-ivory-mute underline hover:text-danger">Unlink</button>
                        </form>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ivory-mute">Not linked to a theme yet.</p>
              )}
              {canEdit && allThemes.some((t) => !linkedIds.has(t.id)) ? (
                <form action={setThemeExpert} className="mt-3 flex flex-wrap items-center gap-2">
                  <input type="hidden" name="speakerId" value={s.id} />
                  <input type="hidden" name="intent" value="link" />
                  <label className="sr-only" htmlFor="theme-link">Theme</label>
                  <select id="theme-link" name="themeId" className="min-w-0 flex-1 rounded-[var(--radius-sm)] bg-ink-2 px-3 py-2 text-sm ring-1 ring-inset ring-line">
                    {allThemes.filter((t) => !linkedIds.has(t.id)).map((t) => <option key={t.id} value={t.id}>{t.parentId ? "↳ " : ""}{t.title}</option>)}
                  </select>
                  <Button type="submit" size="sm" variant="secondary">Link theme</Button>
                </form>
              ) : null}
              {user ? (
                <p className="mt-3 text-sm">
                  <Link href="/themes#suggest" className="text-signal underline">Propose a subtheme or challenge</Link>
                </p>
              ) : null}
            </div>
            <Discussion targetType="speaker" targetId={s.id} path={path} />
          </div>
          <div className="grid content-start gap-4">
            {groups.length || shared.length ? (
              <Card>
                {groups.length ? (
                  <>
                    <p className="eyebrow mb-2">Groups</p>
                    <ul className="mb-4 grid gap-1 text-sm">
                      {groups.map((g) => <li key={g.id}><Link href={`/groups/${g.slug}`} className="hover:text-signal">{g.name}</Link></li>)}
                    </ul>
                  </>
                ) : null}
                {shared.length ? (
                  <>
                    <p className="eyebrow mb-2">Themes shared</p>
                    <ul className="grid gap-1 text-sm">
                      {shared.map((t) => <li key={t.id}><Link href={`/themes/${t.slug}`} className="hover:text-signal">{t.title}</Link></li>)}
                    </ul>
                  </>
                ) : null}
              </Card>
            ) : null}
            {isSteward(user) ? (
              <Card>
                <p className="eyebrow mb-3">Organisers · status</p>
                <div className="flex flex-wrap gap-2">
                  <Badge tone="violet">{humanize(s.status)}</Badge>
                  {SPEAKER_STATUSES.filter((x) => x !== s.status).map((x) => (
                    <form key={x} action={setSpeakerStatus}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="status" value={x} />
                      <Button type="submit" size="sm" variant="ghost">→ {humanize(x)}</Button>
                    </form>
                  ))}
                </div>
              </Card>
            ) : null}
            {canEdit ? (
              <Card>
                <p className="eyebrow mb-3">Edit expert page</p>
                <EditExpertForm id={s.id} d={{ affiliation: s.affiliation, expertise: s.expertise, talkTitle: s.talkTitle, context: s.context, link: s.link }} />
              </Card>
            ) : null}
          </div>
        </div>
      </Section>
    </>
  );
}
