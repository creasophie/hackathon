import Link from "next/link";
import { pickArtwork } from "@/content/artworks";
import { CardLink, EmptyState, LinkButton, PageHeader, Section, Stat, StatusBadge } from "@/components/ui";
import { ProgrammeTabs } from "@/components/programme/nav";
import { ThemeCard } from "@/components/programme/cards";
import { getChallenges, getSessions, getSpeakers, getThemes } from "@/lib/programme";
import { getUpvotes } from "@/lib/engagement";
import { getCurrentUser } from "@/lib/session";

export const metadata = { title: "Programme" };

export default async function ProgrammePage() {
  const [user, themes, challenges, speakers, sessions] = await Promise.all([getCurrentUser(), getThemes(), getChallenges(), getSpeakers(), getSessions()]);
  const votes = await getUpvotes("theme", themes.map((t) => t.id), user?.id);
  const open = challenges.filter((c) => c.challenge.status === "open" || c.challenge.status === "draft").slice(0, 6);
  const sp = (s: string) => speakers.filter((x) => x.speaker.status === s).length;
  const scheduled = sessions.filter((s) => s.status === "scheduled").length;

  return (
    <>
      <PageHeader
        eyebrow="Programme · co-created"
        title="Themes, challenges and the run of show"
        lede="Nothing here is fixed yet. Propose themes, bring a real-world question, suggest experts and sessions. Stewards adopt and schedule what the community backs."
        art={pickArtwork("programme", "future")?.src}
        actions={
          <>
            <LinkButton href="/programme/challenges#submit">Submit a challenge</LinkButton>
            <LinkButton href="/programme/themes#propose" variant="secondary">Propose a theme</LinkButton>
          </>
        }
      />
      <ProgrammeTabs active="/programme" />

      <Section eyebrow="Themes" title="What we hack on" actions={<LinkButton href="/programme/themes" variant="ghost" size="sm">All themes →</LinkButton>}>
        {themes.length === 0 ? (
          <EmptyState title="No themes yet" body="Be the first to propose a theme for the hackathon." action={<LinkButton href="/programme/themes#propose">Propose a theme</LinkButton>} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {themes.map((t) => (
              <ThemeCard key={t.id} theme={t} count={votes.counts.get(t.id) ?? 0} upvoted={votes.mine.has(t.id)} signedIn={!!user} challengeCount={challenges.filter((c) => c.challenge.themeId === t.id).length} />
            ))}
          </div>
        )}
      </Section>

      <Section eyebrow="Challenges" title="Open questions" actions={<LinkButton href="/programme/challenges" variant="ghost" size="sm">All challenges →</LinkButton>}>
        {open.length === 0 ? (
          <EmptyState title="No challenges yet" body="Bring a concrete question from your work as a peacebuilder, researcher or organisation." action={<LinkButton href="/programme/challenges#submit">Submit a challenge</LinkButton>} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {open.map(({ challenge: c, theme }) => (
              <CardLink key={c.id} href={`/programme/challenges/${c.slug}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={c.status} />
                  {theme ? <span className="eyebrow">{theme.title}</span> : null}
                </div>
                <h3 className="mt-3 text-lg font-medium group-hover:text-signal">{c.title}</h3>
                <p className="mt-1 text-sm text-ivory-dim">{c.question}</p>
              </CardLink>
            ))}
          </div>
        )}
      </Section>

      <Section eyebrow="People & sessions" title="Pipeline">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Experts suggested" value={sp("suggested")} hint={<Link href="/programme/speakers" className="hover:text-signal">Suggest someone →</Link>} />
          <Stat label="Contacted" value={sp("contacted")} />
          <Stat label="Confirmed speakers" value={sp("confirmed")} accent="var(--lime)" />
          <Stat label="Sessions" value={sessions.length} hint={<Link href="/programme/schedule" className="hover:text-signal">{scheduled} scheduled · propose one →</Link>} />
        </div>
      </Section>
    </>
  );
}
