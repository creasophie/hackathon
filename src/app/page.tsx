import Link from "next/link";
import { getCommunity } from "@/lib/people";
import { getCurrentUser } from "@/lib/session";
import { Constellation } from "@/components/people/constellation";
import { Hero } from "@/components/home/hero";
import { Invitation, Proposals, HowItWorks, EndSection, EndTicker } from "@/components/home/sections";
import { SnapScroll } from "@/components/home/snap-scroll";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [user, community] = await Promise.all([
    getCurrentUser(),
    getCommunity(),
  ]);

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
          <p className="big jh jline">The people</p>
          <p className="big jh jline">Join <Link href="/join" className="jlink">us</Link></p>
          {community.length ? (
            <Constellation
              meId={user?.id}
              people={community.map((p) => ({ id: p.id, name: p.name, handle: p.handle, organisation: p.organisation, roles: p.participationRoles, disciplines: p.disciplines }))}
            />
          ) : null}
        </div>
      </section>

      <HowItWorks />

      <EndSection />
      <EndTicker />
    </div>
  );
}
