import { notFound } from "next/navigation";
import { getArtwork } from "@/content/artworks";
import { Button, Card, CardLink, EmptyState, LinkButton, PageHeader, Section, StatusBadge } from "@/components/ui";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import { Discussion } from "@/components/engagement/discussion";
import { ProgrammeTabs } from "@/components/programme/nav";
import { getChallenges, getTheme } from "@/lib/programme";
import { getUpvotes } from "@/lib/engagement";
import { getCurrentUser, isSteward } from "@/lib/session";
import { setThemeStatus } from "../../actions";

export default async function ThemePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const theme = await getTheme(slug);
  if (!theme) notFound();
  const [user, list] = await Promise.all([getCurrentUser(), getChallenges({ themeId: theme.id })]);
  const votes = await getUpvotes("theme", [theme.id], user?.id);
  const art = getArtwork(theme.artwork);
  const path = `/programme/themes/${slug}`;

  return (
    <>
      <PageHeader
        eyebrow="Theme"
        title={theme.title}
        lede={theme.tagline}
        art={art?.src}
        artAlt={art ? `${art.title} by ${art.artist}` : ""}
        actions={
          <>
            <UpvoteButton targetType="theme" targetId={theme.id} count={votes.counts.get(theme.id) ?? 0} upvoted={votes.mine.has(theme.id)} signedIn={!!user} path={path} />
            <LinkButton href={`/programme/challenges?theme=${theme.id}#submit`}>Add a challenge to this theme</LinkButton>
          </>
        }
      >
        <div className="mt-6"><StatusBadge status={theme.status} /></div>
      </PageHeader>
      <ProgrammeTabs active="/programme/themes" />
      <Section>
        <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <div className="grid gap-8">
            <p className="prose-wpgp whitespace-pre-line text-lg text-ivory-dim">{theme.description}</p>
            <div>
              <h2 className="display mb-4 text-3xl">Challenges</h2>
              {list.length === 0 ? (
                <EmptyState title="No challenges under this theme yet" body="Turn the theme into a concrete “How might we…” question." action={<LinkButton href={`/programme/challenges?theme=${theme.id}#submit`}>Submit a challenge</LinkButton>} />
              ) : (
                <div className="grid gap-3">
                  {list.map(({ challenge: c }) => (
                    <CardLink key={c.id} href={`/programme/challenges/${c.slug}`}>
                      <StatusBadge status={c.status} />
                      <h3 className="mt-2 text-lg font-medium group-hover:text-signal">{c.title}</h3>
                      <p className="mt-1 text-sm text-ivory-dim">{c.question}</p>
                    </CardLink>
                  ))}
                </div>
              )}
            </div>
            <Discussion targetType="theme" targetId={theme.id} path={path} />
          </div>
          {isSteward(user) ? (
            <Card className="h-fit">
              <p className="eyebrow mb-3">Steward</p>
              <div className="flex flex-wrap gap-2">
                {(["adopted", "proposed", "archived"] as const).filter((s) => s !== theme.status).map((s) => (
                  <form key={s} action={setThemeStatus}>
                    <input type="hidden" name="id" value={theme.id} />
                    <input type="hidden" name="status" value={s} />
                    <Button type="submit" size="sm" variant={s === "adopted" ? "lime" : "secondary"}>
                      {s === "adopted" ? "Adopt theme" : s === "archived" ? "Archive" : "Back to proposed"}
                    </Button>
                  </form>
                ))}
              </div>
            </Card>
          ) : null}
        </div>
      </Section>
    </>
  );
}
