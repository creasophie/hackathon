import Link from "next/link";
import { getRecentActivity } from "@/lib/art-pulse";
import { getCommunity, peopleStats } from "@/lib/people";
import { getThemesWithSubmitter } from "@/lib/programme";
import { getCurrentUser } from "@/lib/session";
import { Constellation } from "@/components/people/constellation";
import { MethodStages } from "@/components/method/stages";
import { ActivityList } from "@/components/home/activity-list";
import { Hero } from "@/components/home/hero";
import { LinkButton } from "@/components/ui/button";
import { DISCIPLINES } from "@/lib/taxonomy";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [user, community, stats, themes, recent] = await Promise.all([
    getCurrentUser(),
    getCommunity(),
    peopleStats(),
    getThemesWithSubmitter(),
    getRecentActivity(6),
  ]);
  const latest = themes.filter((t) => t.theme.status !== "archived").sort((a, b) => b.theme.createdAt.getTime() - a.theme.createdAt.getTime()).slice(0, 4);
  const fields = DISCIPLINES.filter((d) => stats.disciplineCounts[d] > 0).length;

  return (
    <>
      <Hero
        lead="A public lab for imagining, building and financing peace."
        eventLine={["Fri 22", "Jan 2027"]}
        place="13:00 to 17:00 / De Waag Society, Amsterdam"
        description="An inaugural AI Hackathon: bringing together creative thinkers, technologists, artists and peacebuilders to imagine and build new possibilities for peace."
      />

      <section className="wrap py-16 sm:py-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-3">Collective intelligence</p>
            <h2 className="display text-[clamp(2rem,4.5vw,3.4rem)]">
              {stats.total} {stats.total === 1 ? "person" : "people"}, {fields} {fields === 1 ? "field" : "fields"}.
            </h2>
          </div>
          <LinkButton href="/people" variant="secondary">The community →</LinkButton>
        </div>
        {community.length ? (
          <Constellation
            meId={user?.id}
            people={community.map((p) => ({ id: p.id, name: p.name, handle: p.handle, organisation: p.organisation, roles: p.participationRoles, disciplines: p.disciplines }))}
          />
        ) : null}
      </section>

      <section className="wrap pb-16 sm:pb-24">
        <p className="eyebrow mb-3">How it works</p>
        <h2 className="display mb-8 text-[clamp(2rem,4.5vw,3.4rem)]">Collect, experiment, realize.</h2>
        <MethodStages />
        <p className="mt-4 text-sm"><Link href="/programme" className="text-signal underline">How the day works →</Link></p>
      </section>

      <section className="border-y border-line bg-ink-1">
        <div className="wrap grid gap-10 py-16 sm:py-20 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow mb-3">Themes</p>
                <h2 className="display text-[clamp(1.8rem,3.6vw,2.8rem)]">What we could work on</h2>
              </div>
              <Link href="/themes" className="text-sm text-signal underline">All themes →</Link>
            </div>
            {latest.length ? (
              <ul className="grid gap-3">
                {latest.map(({ theme: t, submitter }) => (
                  <li key={t.id}>
                    <Link href={`/themes/${t.slug}`} className="group block rounded-[var(--radius)] bg-ink p-4 ring-1 ring-inset ring-line hover:ring-line-strong">
                      <p className="font-medium group-hover:text-signal">{t.title}</p>
                      <p className="mt-1 line-clamp-2 text-sm text-ivory-dim">{t.tagline ?? t.description}</p>
                      {submitter?.name ? <p className="mt-1 text-xs text-ivory-mute">shared by {submitter.name}</p> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-ivory-dim">Nothing shared yet. <Link href="/themes#suggest" className="text-signal underline">Be the first</Link>.</p>
            )}
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="eyebrow">Latest activity</p>
              <Link href="/activity" className="text-xs text-signal underline">All activity</Link>
            </div>
            <ActivityList rows={recent} dense />
          </div>
        </div>
      </section>

      <section className="wrap py-20 text-center sm:py-28">
        <h2 className="display mx-auto max-w-3xl text-[clamp(2rem,5vw,3.8rem)]">Peace deserves the same speed, talent and ambition.</h2>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <LinkButton href="/vision" size="lg" variant="secondary">Read the vision</LinkButton>
          <LinkButton href="/experts" size="lg" variant="secondary">Meet the experts</LinkButton>
        </div>
      </section>
    </>
  );
}
