import { and, eq } from "drizzle-orm";
import { db, schema } from "./db";

const { proposals, polls, pollOptions, ideas, keyDecisions } = schema;

export async function seedDecide() {
  const seedProposals: (typeof proposals.$inferInsert & { pollOptions?: string[] })[] = [
    {
      title: "Adopt consent-based decision-making for the organising phase",
      summary: "Until the event, proposals pass unless someone raises a reasoned objection that the group cannot resolve.",
      body:
        "We are a growing, open group without a formal organisation yet. Majority voting would favour whoever shows up; unanimity would stall us.\n\nProposal: during the organising phase, every formal decision uses consent. A proposal is open for discussion for at least 5 days. Anyone may support, stay neutral, raise a concern, or object with a reason. Objections must explain how the proposal harms the initiative's goals; stewards help integrate them. If no objections remain, the proposal is accepted.\n\nStewards rotate every two months and only move proposals through their states — they do not decide alone.",
      category: "governance",
      decisionMethod: "consent",
      resolvesKey: "governance",
      resolvesValue: "Consent-based decisions with rotating stewards during the organising phase",
      status: "discussion",
    },
    {
      title: "Hold the hackathon on 15–17 January 2027",
      summary: "Fix the date so we can book a venue, approach partners and open registration.",
      body:
        "Mid-January has been the working assumption. Without a fixed date we cannot confirm a venue, sign partners or open registration.\n\nProposal: Friday 15 – Sunday 17 January 2027. It avoids the holidays, gives three months of promotion after the announcement, and fits a 48-hour format with a Friday evening opening.\n\nThe attached poll lets everyone compare this with the neighbouring weekends before stewards move this to a decision.",
      category: "date",
      decisionMethod: "poll",
      resolvesKey: "date",
      resolvesValue: "15–17 January 2027",
      status: "discussion",
      pollOptions: ["8–10 January 2027", "15–17 January 2027", "22–24 January 2027"],
    },
  ];

  for (const { pollOptions: opts, ...p } of seedProposals) {
    const [existing] = await db.select().from(proposals).where(eq(proposals.title, p.title)).limit(1);
    if (existing) continue;
    const [row] = await db.insert(proposals).values(p).returning();
    if (opts?.length) {
      const [poll] = await db
        .insert(polls)
        .values({ question: "Which weekend in January 2027 works best?", kind: "single", proposalId: row.id })
        .returning();
      await db.insert(pollOptions).values(opts.map((label, i) => ({ pollId: poll.id, label, sortOrder: i })));
    }
    if (p.resolvesKey) {
      await db
        .update(keyDecisions)
        .set({ proposalId: row.id, status: "proposed" })
        .where(and(eq(keyDecisions.key, p.resolvesKey), eq(keyDecisions.status, "open")));
    }
  }

  const seedIdeas: (typeof ideas.$inferInsert)[] = [
    { title: "Pair every team with a peacebuilder from a conflict region", body: "Lived experience in every team keeps solutions grounded.", tag: "programme" },
    { title: "Live-translate the opening and closing sessions", body: "So participants from everywhere can follow — and so we practise what we preach.", tag: "community" },
    { title: "Open-source everything built during the weekend", body: "Make an open licence the default for all projects.", tag: "results" },
    { title: "A quiet room with art from the collection", body: "A calm space to recharge during 48 intense hours.", tag: "art" },
    { title: "Follow-up fund for the three most promising projects", body: "Prototypes die after hackathons; reserve budget to continue the best.", tag: "budget" },
  ];
  for (const idea of seedIdeas) {
    const [existing] = await db.select({ id: ideas.id }).from(ideas).where(eq(ideas.title, idea.title)).limit(1);
    if (!existing) await db.insert(ideas).values(idea);
  }

  const q = "Which format should the hackathon take?";
  const [existingPoll] = await db.select({ id: polls.id }).from(polls).where(eq(polls.question, q)).limit(1);
  if (!existingPoll) {
    const [poll] = await db.insert(polls).values({ question: q, kind: "ranked", description: "Rank the options; a Borda count shows the broadest support." }).returning();
    await db.insert(pollOptions).values(
      ["48 hours in person", "72 hours, hybrid with remote teams", "Multi-day festival with hack tracks"].map((label, i) => ({ pollId: poll.id, label, sortOrder: i })),
    );
  }
}
