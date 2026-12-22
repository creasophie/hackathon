import "server-only";
import { creditedHandle, creditedName, publicName } from "@/lib/privacy";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { siteContent, users } from "@/db/schema";

/** Editable copy blocks, with the text shown until an organiser writes their own. */
export const CONTENT_DEFAULTS = {
  "funding.approach": {
    title: "How we approach funding",
    body: `Funding is one of the underlying themes of World Peace Goes Public: if peace is the most valuable investment we can make, how do we make investing in it possible, open and accountable?

For now we keep it simple and transparent. Costs and income are on the public budget, partners are listed once they commit, and offers of support are followed up personally. No money is collected through this platform.

Several ideas are being explored but nothing is decided: a small personal contribution from participants, a shared community fund, blockchain-based participation, and prizes for results. These are open questions for the organisers and the community.`,
  },
  "programme.format": {
    title: "A proposed day (draft)",
    body: `This is a first proposal for the shape of the afternoon, 13:00 to 17:00, without lunch. It is a draft: add to it below.

13:00 · Opening, about an hour. A short general introduction, then experts who each take three minutes for real problems and the subthemes they see. Then a circle: we ask the group questions and people step forward when a question applies to them, so everyone sees who is in the room and what they know. Groups of four or five form from there.

Block 1 · Collect. Each group talks without screens, with a recorder in the middle. At the end the conversation goes into AI for a summary, framed by the experts' questions and our goals.

Break, about twenty minutes.

Block 2 · Experiment and realize. AI proposes several directions, not one. The group picks one, improves it and shapes it into something tangible. Two groups on the same subtheme may swap a member halfway.

16:00 · Presentations, and what happens next.

17:00 · End.`,
  },
} as const;

export type ContentKey = keyof typeof CONTENT_DEFAULTS;
export const CONTENT_KEYS = Object.keys(CONTENT_DEFAULTS) as ContentKey[];

export async function getContent(key: ContentKey) {
  const [row] = await db
    .select({ title: siteContent.title, body: siteContent.body, updatedAt: siteContent.updatedAt, editor: publicName })
    .from(siteContent)
    .leftJoin(users, eq(users.id, siteContent.updatedById))
    .where(eq(siteContent.key, key))
    .limit(1);
  return row ?? { ...CONTENT_DEFAULTS[key], updatedAt: null, editor: null };
}
