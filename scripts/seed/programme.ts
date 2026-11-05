import { eq } from "drizzle-orm";
import { db, schema } from "./db";

/** Proposed (not adopted) themes, draft/open challenges and proposed sessions. No fake speakers. */
export async function seedProgramme() {
  const themes = [
    {
      slug: "peace-as-an-economy",
      title: "Peace as an economy",
      tagline: "Prefinancing prevention: make peace pay before war costs.",
      description: "Prevention is vastly cheaper than reconstruction, yet almost no money flows to it in time. How do we build financial instruments, incentives and markets that fund peace before conflict escalates?",
      sortOrder: 1,
      challenges: [
        { slug: "prefinance-prevention", title: "Prefinancing prevention", question: "How might we let investors and governments prefinance conflict prevention and share in the savings?", description: "Design a model (bond, fund or contract) that pays out when prevention succeeds, with measurable outcomes.", skills: ["finance", "economics", "policy", "data"], status: "open" as const },
      ],
    },
    {
      slug: "early-warning-collective-intelligence",
      title: "Early warning & collective intelligence",
      tagline: "See escalation coming, together.",
      description: "Signals of rising tension are scattered across local voices, data and media. How can collective intelligence and AI help communities and responders see risk earlier and act on it?",
      sortOrder: 2,
      challenges: [
        { slug: "local-signals-early-warning", title: "Local signals, early action", question: "How might we turn local community observations into trusted early-warning signals that responders act on?", description: "Combine community reporting with open data, while protecting the people who report.", skills: ["data science", "UX research", "privacy", "conflict analysis"], status: "open" as const },
        { slug: "misinformation-escalation-map", title: "Mapping misinformation-driven escalation", question: "How might we detect when misinformation is starting to drive real-world escalation?", description: "Explore methods to link information flows to offline tension indicators.", skills: ["NLP", "journalism", "network analysis"], status: "draft" as const },
      ],
    },
    {
      slug: "trust-infrastructure",
      title: "Trust infrastructure",
      tagline: "Verification, provenance and shared records people can rely on.",
      description: "Peace agreements, aid and evidence depend on trust. Which verification tools, provenance systems or (where useful) blockchains can make commitments checkable without central gatekeepers?",
      sortOrder: 3,
      challenges: [
        { slug: "verifiable-ceasefire-commitments", title: "Verifiable commitments", question: "How might we make ceasefire and aid commitments publicly verifiable without exposing vulnerable people?", description: "Look at provenance, cryptographic attestations and open registries.", skills: ["cryptography", "blockchain", "humanitarian law"], status: "draft" as const },
      ],
    },
    {
      slug: "narratives-art-against-polarisation",
      title: "Narratives & art against polarisation",
      tagline: "Stories and images that make room for the other.",
      description: "Polarisation is fed by stories. Artists, storytellers and technologists can build narratives and experiences that reopen conversation across divides.",
      sortOrder: 4,
      challenges: [
        { slug: "depolarising-story-formats", title: "Depolarising story formats", question: "How might we design story formats that people on opposite sides actually want to share?", description: "Prototype formats (interactive, visual, audio) and test them with real audiences.", skills: ["storytelling", "design", "behavioural science"], status: "open" as const },
      ],
    },
    {
      slug: "tools-for-peacebuilders",
      title: "Tools for peacebuilders",
      tagline: "Practical software for people doing the work.",
      description: "Mediators, local organisers and NGOs often work with spreadsheets and messaging apps. What tools would make their daily work safer, faster and better connected?",
      sortOrder: 5,
      challenges: [
        { slug: "mediator-toolkit", title: "A toolkit for mediators", question: "How might we give mediators a secure, simple tool to prepare, document and follow up dialogues?", description: "Start from interviews with practising mediators; design for low connectivity.", skills: ["product design", "security", "mobile"], status: "open" as const },
      ],
    },
  ];

  for (const t of themes) {
    await db
      .insert(schema.themes)
      .values({ slug: t.slug, title: t.title, tagline: t.tagline, description: t.description, sortOrder: t.sortOrder, status: "proposed", artwork: null })
      .onConflictDoNothing();
    const [row] = await db.select({ id: schema.themes.id }).from(schema.themes).where(eq(schema.themes.slug, t.slug)).limit(1);
    for (const c of t.challenges) {
      await db
        .insert(schema.challenges)
        .values({ slug: c.slug, title: c.title, question: c.question, description: c.description, skillsNeeded: c.skills, status: c.status, themeId: row?.id ?? null })
        .onConflictDoNothing();
    }
  }

  const sessions = [
    { title: "Opening: why peace goes public", kind: "ceremony" as const, description: "Welcome, intentions and the questions we came for. Hosted together with artists and peacebuilders." },
    { title: "Hacking kick-off & team formation", kind: "hacking" as const, description: "Challenge owners pitch their questions, teams form around them, hacking starts." },
    { title: "Demo night", kind: "demo" as const, description: "Teams show what they built and what they need to continue." },
  ];
  for (const s of sessions) {
    const [exists] = await db.select({ id: schema.programmeSessions.id }).from(schema.programmeSessions).where(eq(schema.programmeSessions.title, s.title)).limit(1);
    if (!exists) await db.insert(schema.programmeSessions).values({ ...s, status: "proposed", hostName: "Organising circle" });
  }
}
