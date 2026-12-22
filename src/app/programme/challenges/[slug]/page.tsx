import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, Card, CardLink, PageHeader, Section, StatusBadge, MembersOnly } from "@/components/ui";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import { Discussion } from "@/components/engagement/discussion";
import { ProgrammeTabs } from "@/components/programme/nav";
import { CHALLENGE_STATUSES, getChallenge, getChallengeTeams } from "@/lib/programme";
import { getUpvotes } from "@/lib/engagement";
import { getCurrentUser, isSteward } from "@/lib/session";
import { humanize } from "@/lib/utils";
import { setChallengeStatus, startTeam } from "../../actions";

export default async function ChallengePage({ params }: { params: Promise<{ slug: string }> }) {
  if (!(await getCurrentUser())) return <MembersOnly eyebrow="Programme" title="Challenge" next="/programme/challenges" />;
  const { slug } = await params;
  const row = await getChallenge(slug);
  if (!row) notFound();
  const { challenge: c, theme } = row;
  const [user, teams] = await Promise.all([getCurrentUser(), getChallengeTeams(c.id)]);
  const votes = await getUpvotes("challenge", [c.id], user?.id);
  const path = `/programme/challenges/${slug}`;
  const canManage = isSteward(user) || (user && user.id === c.ownerId);

  return (
    <>
      <PageHeader eyebrow={theme ? `Challenge · ${theme.title}` : "Challenge"} title={c.title} lede={<span className="display text-2xl text-ivory">{c.question}</span>}>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <UpvoteButton targetType="challenge" targetId={c.id} count={votes.counts.get(c.id) ?? 0} upvoted={votes.mine.has(c.id)} signedIn={!!user} path={path} />
          <StatusBadge status={c.status} />
          {c.ownerName ? <span className="text-sm text-ivory-dim">Brought by <strong className="text-ivory">{c.ownerName}</strong></span> : null}
        </div>
      </PageHeader>
      <ProgrammeTabs active="/programme/challenges" />
      <Section>
        <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <div className="grid gap-8">
            <p className="prose-wpgp whitespace-pre-line text-lg text-ivory-dim">{c.description}</p>
            {c.context ? <p className="prose-wpgp whitespace-pre-line text-ivory-dim">{c.context}</p> : null}
            <Discussion targetType="challenge" targetId={c.id} path={path} />
          </div>
          <aside className="grid h-fit gap-4">
            <Card>
              <p className="eyebrow mb-3">Skills needed</p>
              {c.skillsNeeded.length ? (
                <div className="flex flex-wrap gap-1.5">{c.skillsNeeded.map((s) => <Badge key={s} tone="muted">{s}</Badge>)}</div>
              ) : (
                <p className="text-sm text-ivory-mute">Not specified yet.</p>
              )}
            </Card>
            <Card>
              <p className="eyebrow mb-3">Teams on this challenge</p>
              {teams.length === 0 ? <p className="mb-4 text-sm text-ivory-mute">No team yet. Be the first.</p> : (
                <ul className="mb-4 grid gap-2">
                  {teams.map((t) => (
                    <li key={t.id}>
                      <CardLink href={`/groups/${t.slug}`} className="p-3 sm:p-3">
                        <span className="font-medium group-hover:text-signal">{t.name}</span> <StatusBadge status={t.status} className="ml-2" />
                      </CardLink>
                    </li>
                  ))}
                </ul>
              )}
              {user ? (
                <form action={startTeam} className="grid gap-2">
                  <input type="hidden" name="challengeId" value={c.id} />
                  <input name="name" placeholder="Team name (optional)" className="w-full rounded-[var(--radius-sm)] bg-ink-2 px-3 py-2 text-sm ring-1 ring-inset ring-line outline-none focus:ring-signal/70" />
                  <Button type="submit">Start a team for this challenge</Button>
                </form>
              ) : (
                <Link href={`/login?next=${encodeURIComponent(path)}`} className="text-sm text-signal hover:underline">Sign in to start a team →</Link>
              )}
            </Card>
            {canManage ? (
              <Card>
                <p className="eyebrow mb-3">{isSteward(user) ? "Steward" : "Owner"}: status</p>
                <div className="flex flex-wrap gap-2">
                  {CHALLENGE_STATUSES.filter((s) => s !== c.status).map((s) => (
                    <form key={s} action={setChallengeStatus}>
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="status" value={s} />
                      <Button type="submit" size="sm" variant="secondary">{humanize(s)}</Button>
                    </form>
                  ))}
                </div>
              </Card>
            ) : null}
          </aside>
        </div>
      </Section>
    </>
  );
}
