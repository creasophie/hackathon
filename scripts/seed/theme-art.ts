import { eq } from "drizzle-orm";
import { db, schema } from "./db";

/** Curated pairing of seeded themes with works from the collection (only fills empty slots). */
const PAIRS: Record<string, string> = {
  "peace-as-an-economy": "nicolas-bets-hotel-amour-5",
  "early-warning-collective-intelligence": "jvde-exhibition-3-key-visual",
  "trust-infrastructure": "nicolas-bets-water-groove-1",
  "narratives-art-against-polarisation": "nicolas-bets-bigoudis-party-2-2",
  "tools-for-peacebuilders": "nicolas-bets-sahara",
};

export async function seedThemeArt() {
  for (const [slug, artwork] of Object.entries(PAIRS)) {
    const [t] = await db.select().from(schema.themes).where(eq(schema.themes.slug, slug)).limit(1);
    if (t && !t.artwork) await db.update(schema.themes).set({ artwork }).where(eq(schema.themes.id, t.id));
  }
}
