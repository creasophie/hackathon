import { and, eq } from "drizzle-orm";
import { db, schema } from "./db";

const { workstreams, milestones, tasks, documents, documentRevisions } = schema;

type M = { title: string; dueDate: string; description?: string };
type T = { title: string; description?: string; priority?: "low" | "normal" | "high" | "critical"; dueDate?: string };

const plan: Record<string, { milestones: M[]; tasks: T[] }> = {
  "venue-production": {
    milestones: [
      { title: "Venue shortlist agreed", dueDate: "2026-11-20", description: "Target: a shortlist of candidate venues, including De Beurs, compared on capacity, cost and accessibility." },
      { title: "Venue decision", dueDate: "2026-12-01", description: "Target date for a venue proposal to be decided. Not decided until the community confirms it." },
      { title: "Production plan ready", dueDate: "2026-12-20" },
    ],
    tasks: [
      { title: "Write the venue requirements list", description: "Capacity, power, wifi, accessibility, quiet rooms, catering.", priority: "high", dueDate: "2026-11-15" },
      { title: "Contact candidate venues for availability in January", priority: "high" },
      { title: "Sketch a floor plan for hacking, stage and exhibition", priority: "normal" },
    ],
  },
  "programme-content": {
    milestones: [
      { title: "Themes shortlisted", dueDate: "2026-11-25" },
      { title: "Programme outline published", dueDate: "2026-12-10", description: "A first outline of the run of show, open for comments." },
      { title: "Challenges finalised", dueDate: "2026-12-22" },
    ],
    tasks: [
      { title: "Collect challenge proposals from peacebuilding organisations", priority: "high" },
      { title: "Draft the run-of-show skeleton", priority: "normal" },
      { title: "Build a speaker long-list", priority: "low" },
    ],
  },
  "community-participants": {
    milestones: [
      { title: "Registration opens", dueDate: "2026-11-30", description: "Target for opening participant registration, once date and capacity are decided." },
      { title: "Mentor & expert pool formed", dueDate: "2026-12-15" },
    ],
    tasks: [
      { title: "Write the participant code of conduct (draft)", priority: "high" },
      { title: "Map communities to invite: hackers, peacebuilders, artists", priority: "normal" },
    ],
  },
  "partners-funding": {
    milestones: [
      { title: "First budget draft shared", dueDate: "2026-11-22" },
      { title: "Funding principles agreed", dueDate: "2026-12-05" },
    ],
    tasks: [
      { title: "Draft a transparent budget with cost ranges", priority: "high" },
      { title: "List foundations with peace & tech programmes", priority: "normal" },
    ],
  },
  "art-culture": { milestones: [], tasks: [{ title: "Propose a curatorial concept for the exhibition" }, { title: "Inventory artworks available for loan" }] },
  "platform-tech": { milestones: [{ title: "Platform open to all participants", dueDate: "2026-11-30" }], tasks: [{ title: "Set up project submission flow", priority: "high" }, { title: "Plan hacking infrastructure (wifi, compute, repos)" }] },
  communication: { milestones: [{ title: "Public announcement", dueDate: "2026-12-12" }], tasks: [{ title: "Write the story in 300 words" }, { title: "Set up newsletter and social channels" }] },
  "governance-legal": { milestones: [{ title: "Decision-making guide adopted", dueDate: "2026-11-28" }], tasks: [{ title: "Compare legal vehicles: foundation, host organisation, cooperative", priority: "high" }, { title: "Draft privacy statement for participant data" }] },
};

const docs = [
  {
    slug: "how-this-platform-works",
    title: "How this platform works",
    kind: "guide" as const,
    body: `# How this platform works

This platform is how the hackathon gets organised: in the open, by everyone who joins.

# Where things live
- Organise: workstreams, tasks, milestones and the calendar
- Groups: working groups carry the organising, hackathon teams form around challenges
- Docs: shared knowledge that anyone can edit, with full revision history
- Decide: proposals and the key decisions (date, venue, format) that are still open

# How to help
Pick a workstream, claim an unowned task, and move it across the board. If something is missing, create the task. Nothing is confirmed until it has been decided here.`,
  },
  {
    slug: "decision-making-guide-draft",
    title: "Decision-making guide (draft)",
    kind: "decision_record" as const,
    body: `# Decision-making guide (draft)

This is a draft proposal for how we decide. It is itself open for discussion and change.

# Principles
- Anyone can propose; proposals are public
- Decisions are made by consent: we proceed unless there is a reasoned objection
- Stewards facilitate and record decisions; they do not own them

# Process
- Write a proposal with the problem, the proposal and its trade-offs
- Discuss for at least five days
- Stewards check for objections and record the outcome as a key decision`,
  },
];

export async function seedOrganise() {
  const streams = await db.select().from(workstreams);
  for (const ws of streams) {
    const p = plan[ws.slug];
    if (!p) continue;
    const msIds: string[] = [];
    for (const m of p.milestones) {
      const [existing] = await db.select().from(milestones).where(and(eq(milestones.title, m.title), eq(milestones.workstreamId, ws.id))).limit(1);
      if (existing) msIds.push(existing.id);
      else {
        const [row] = await db.insert(milestones).values({ ...m, workstreamId: ws.id }).returning();
        msIds.push(row.id);
      }
    }
    for (const [i, t] of p.tasks.entries()) {
      const [existing] = await db.select({ id: tasks.id }).from(tasks).where(and(eq(tasks.title, t.title), eq(tasks.workstreamId, ws.id))).limit(1);
      if (existing) continue;
      await db.insert(tasks).values({ ...t, workstreamId: ws.id, milestoneId: msIds[i] ?? msIds[0] ?? null });
    }
  }
  const venue = streams.find((w) => w.slug === "venue-production");
  await db
    .insert(schema.groups)
    .values({ slug: "venue-scouting", name: "Venue scouting", kind: "working_group", purpose: "Compare candidate venues (De Beurs among them) and prepare a venue proposal for the community to decide.", lookingFor: "People with event-production or facility-management experience", workstreamId: venue?.id ?? null })
    .onConflictDoNothing();
  for (const d of docs) {
    const [row] = await db.insert(documents).values(d).onConflictDoNothing().returning();
    if (row) await db.insert(documentRevisions).values({ documentId: row.id, title: d.title, body: d.body, note: "Seeded starter version" });
  }
}
