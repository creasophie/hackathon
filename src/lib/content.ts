import "server-only";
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
} as const;

export type ContentKey = keyof typeof CONTENT_DEFAULTS;
export const CONTENT_KEYS = Object.keys(CONTENT_DEFAULTS) as ContentKey[];

export async function getContent(key: ContentKey) {
  const [row] = await db
    .select({ title: siteContent.title, body: siteContent.body, updatedAt: siteContent.updatedAt, editor: users.name })
    .from(siteContent)
    .leftJoin(users, eq(users.id, siteContent.updatedById))
    .where(eq(siteContent.key, key))
    .limit(1);
  return row ?? { ...CONTENT_DEFAULTS[key], updatedAt: null, editor: null };
}
