import { sql } from "drizzle-orm";
import { db, schema } from "./db";

/**
 * Foundational, honest starting state: the open questions that the community
 * must decide, and the workstreams needed to make the hackathon happen.
 * Nothing here is presented as confirmed.
 */
export async function seedCore() {
  const kd: (typeof schema.keyDecisions.$inferInsert)[] = [
    { key: "date", label: "Date", question: "When exactly does the hackathon take place?", value: "Mid-January 2027 (to be decided)", status: "open", sortOrder: 1 },
    { key: "venue", label: "Venue", question: "Where do we gather?", value: "De Beurs, Amsterdam (envisioned, not confirmed)", status: "proposed", sortOrder: 2 },
    { key: "format", label: "Format", question: "How long, and in what shape: 48h in person, hybrid, multi-day festival?", value: "Open: 48–72 hours, in person with remote participation", status: "open", sortOrder: 3 },
    { key: "capacity", label: "Capacity", question: "How many participants can and should we host?", value: "Open: target range 300–800", status: "open", sortOrder: 4 },
    { key: "governance", label: "Governance", question: "How do we make decisions and who stewards the initiative?", value: "Interim: open proposals, consent-based decisions, rotating stewards", status: "proposed", sortOrder: 5 },
    { key: "organisation", label: "Organisation", question: "Which legal entity or host organisation carries the event?", value: "Open: no organisation yet", status: "open", sortOrder: 6 },
    { key: "funding", label: "Funding model", question: "How is the event financed, and on what terms do we accept money?", value: "Open: transparent mix of sponsors, foundations and in-kind support", status: "open", sortOrder: 7 },
    { key: "themes", label: "Themes", question: "Which themes and challenges form the core of the hackathon?", value: "Open: themes being proposed by the community", status: "open", sortOrder: 8 },
  ];
  for (const row of kd) {
    await db.insert(schema.keyDecisions).values(row).onConflictDoNothing();
  }

  const ws: (typeof schema.workstreams.$inferInsert)[] = [
    { slug: "venue-production", title: "Venue & production", summary: "Secure the venue, and make the space, tech, catering and logistics work.", accent: "#FF5B1F", icon: "building", sortOrder: 1 },
    { slug: "programme-content", title: "Programme & challenges", summary: "Shape themes, challenges, speakers and the run of show.", accent: "#D4F25A", icon: "spark", sortOrder: 2 },
    { slug: "partners-funding", title: "Partners & funding", summary: "Build the budget, find sponsors and foundations, design bounties and prizes.", accent: "#9D8CFF", icon: "coins", sortOrder: 3 },
    { slug: "community-participants", title: "Community & participants", summary: "Grow the community and welcome hackers, experts and peacebuilders.", accent: "#5EE0E6", icon: "people", sortOrder: 4 },
    { slug: "art-culture", title: "Art & culture", summary: "Curate the art collection, exhibitions and the visual language of the event.", accent: "#F3EDE2", icon: "palette", sortOrder: 5 },
    { slug: "platform-tech", title: "Platform & tech", summary: "Build and run this platform, the hacking infrastructure and the tooling.", accent: "#FF8A5B", icon: "code", sortOrder: 6 },
    { slug: "communication", title: "Communication & story", summary: "Tell the story, run the channels, prepare press and documentation.", accent: "#C9B8FF", icon: "megaphone", sortOrder: 7 },
    { slug: "governance-legal", title: "Governance & legal", summary: "Decide how we decide, choose a legal vehicle, handle contracts and privacy.", accent: "#B7E3E6", icon: "scale", sortOrder: 8 },
  ];
  for (const row of ws) {
    await db.insert(schema.workstreams).values(row).onConflictDoNothing();
  }
  await db.execute(sql`select 1`);
}
