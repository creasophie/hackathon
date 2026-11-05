import { eq } from "drizzle-orm";
import { db, schema } from "./db";

/** Honest starting state: one preferred (unconfirmed) venue, a checklist, a draft estimate. No partners, no income. */
export async function seedResources() {
  const { venues, requirements, budgetLines } = schema;
  const venueName = "De Beurs (Beurs van Berlage)";
  const [existing] = await db.select({ id: venues.id }).from(venues).where(eq(venues.name, venueName)).limit(1);
  if (!existing) {
    await db.insert(venues).values({
      name: venueName,
      city: "Amsterdam",
      address: "Damrak 243",
      description: "Historic exchange building in the centre of Amsterdam. Envisioned as the home of the hackathon — not confirmed. Availability, terms and cost still need to be explored.",
      capacity: 1000,
      status: "candidate",
      isPreferred: true,
      costEstimate: null,
      pros: "Iconic, central, symbolic: a former exchange turned public house\nMultiple halls for plenaries and team spaces\nWalking distance from Amsterdam Centraal",
      cons: "Capacity ~1000 to be verified per hall\nCost unknown — needs a quote\nAvailability for our dates unknown",
      website: "https://www.beursvanberlage.com",
    });
  }

  const reqs: { category: (typeof requirements.$inferInsert)["category"]; title: string; notes?: string }[] = [
    { category: "venue", title: "Confirm venue availability for candidate dates" },
    { category: "venue", title: "Floor plan: plenary, team tables, quiet rooms, art exhibition" },
    { category: "av_tech", title: "Stage AV: sound, projection, microphones" },
    { category: "av_tech", title: "Livestream & recording of plenary sessions" },
    { category: "av_tech", title: "Robust Wi-Fi and power for ~1000 devices" },
    { category: "catering", title: "Catering for 48–72 hours, incl. vegetarian/vegan/halal" },
    { category: "accessibility", title: "Step-free access, quiet room, accessibility information" },
    { category: "safety", title: "Safety plan, first aid, overnight security" },
    { category: "travel", title: "Travel grants process for participants from conflict regions" },
    { category: "communication", title: "Signage and wayfinding in the venue" },
  ];
  const have = new Set((await db.select({ t: requirements.title }).from(requirements)).map((r) => r.t));
  for (const r of reqs) if (!have.has(r.title)) await db.insert(requirements).values(r);

  const lines = [
    { category: "Venue", title: "Venue hire", amount: 60000 },
    { category: "Production", title: "AV & streaming", amount: 40000 },
    { category: "Catering", title: "Catering (food & drinks, 3 days)", amount: 50000 },
    { category: "Participants", title: "Travel grants", amount: 30000 },
    { category: "Prizes", title: "Prizes pool", amount: 25000 },
    { category: "Production", title: "Production & logistics", amount: 20000 },
    { category: "Communication", title: "Communication & documentation", amount: 10000 },
  ];
  const haveLines = new Set((await db.select({ t: budgetLines.title }).from(budgetLines)).map((r) => r.t));
  for (const l of lines)
    if (!haveLines.has(l.title))
      await db.insert(budgetLines).values({ ...l, kind: "expense", status: "estimate", notes: "rough estimate, open for discussion" });
}
