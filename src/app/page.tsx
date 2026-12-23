import Link from "next/link";
import { getRecentActivity } from "@/lib/art-pulse";
import { getCommunity, peopleStats } from "@/lib/people";
import { getCurrentUser } from "@/lib/session";
import { Constellation } from "@/components/people/constellation";
import { ActivityList } from "@/components/home/activity-list";
import { Hero } from "@/components/home/hero";
import { Invitation, Proposals, HowItWorks, LatestActivity, EndSection, EndTicker } from "@/components/home/sections";
import { SnapScroll } from "@/components/home/snap-scroll";
import { Reveal, Lines } from "@/components/home/reveal";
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
          <p className="eyebrow mono-label"><span>Collective intelligence</span><span>{stats.total} {stats.total === 1 ? "person" : "people"}, {fields} {fields === 1 ? "field" : "fields"}</span></p>
          <Reveal as="h2" className="big jh"><Lines lines={["Join us"]} /></Reveal>
          <div className="intro">
            <p>Every star is someone, placed near their field. Lines connect people to everything they bring.</p>
            <p className="mono-label">Join by request. A steward approves, then your invitation arrives by email.</p>
          </div>
          {community.length ? (
            <Constellation
              meId={user?.id}
              people={community.map((p) => ({ id: p.id, name: p.name, handle: p.handle, organisation: p.organisation, roles: p.participationRoles, disciplines: p.disciplines }))}
            />
          ) : null}
          <div className="cta2">
            <Link href="/join">Join by invitation <b>&rarr;</b></Link>
            <Link href="/people">The community <b>&rarr;</b></Link>
          </div>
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
