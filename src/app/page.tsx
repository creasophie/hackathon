import Link from "next/link";
import { getRecentActivity } from "@/lib/art-pulse";
import { getCommunity, peopleStats } from "@/lib/people";
import { getCurrentUser } from "@/lib/session";
import { Constellation } from "@/components/people/constellation";
import { ActivityList } from "@/components/home/activity-list";
import { Hero } from "@/components/home/hero";
import { Invitation, Proposals, HowItWorks, LatestActivity, EndSection, EndTicker } from "@/components/home/sections";
import { SnapScroll } from "@/components/home/snap-scroll";
import { DISCIPLINES } from "@/lib/taxonomy";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [user, community, stats, recent] = await Promise.all([
    getCurrentUser(),
    getCommunity(),
    peopleStats(),
    getRecentActivity(6),
  ]);
  const fields = DISCIPLINES.filter((d) => stats.disciplineCounts[d] > 0).length;

  return (
    <div className="hm">
      <SnapScroll />
      <Hero
        lead="A public lab for imagining, building and financing peace."
        eventLine={["Fri 22", "Jan 2027"]}
        place="13:00 to 17:00 / De Waag Society, Amsterdam"
        description="An inaugural AI Hackathon: bringing together creative thinkers, technologists, artists and peacebuilders to imagine and build new possibilities for peace."
      />

      <Invitation />
      <Proposals />

      <section className="dark join" id="people">
        <div className="inner">
          <Link href="/join" className="big jh jlink">Join</Link>
          {community.length ? (
            <Constellation
              meId={user?.id}
              people={community.map((p) => ({ id: p.id, name: p.name, handle: p.handle, organisation: p.organisation, roles: p.participationRoles, disciplines: p.disciplines }))}
            />
          ) : null}
        </div>
      </section>

      <HowItWorks />

      <LatestActivity>
        <ActivityList rows={recent} dense />
      </LatestActivity>

      <EndSection />
      <EndTicker />
    </div>
  );
}
