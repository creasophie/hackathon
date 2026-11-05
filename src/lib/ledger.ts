import "server-only";
import { createHash } from "node:crypto";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { activity } from "@/db/schema";

export type LedgerBlock = { n: number; hash: string; prev: string; summary: string; at: Date; verb: string };

/**
 * Hash-chains the full public activity log (oldest first): each block's
 * SHA-256 covers its own content plus the previous block's hash, so any
 * rewrite of history changes every fingerprint after it. Computed on read.
 */
export async function getLedger(limit = 12): Promise<{ head: string; length: number; blocks: LedgerBlock[] }> {
  const rows = await db
    .select({ id: activity.id, verb: activity.verb, summary: activity.summary, actorId: activity.actorId, createdAt: activity.createdAt })
    .from(activity)
    .orderBy(asc(activity.createdAt), asc(activity.id));
  let prev = "0".repeat(64);
  const blocks: LedgerBlock[] = rows.map((r, i) => {
    const hash = createHash("sha256")
      .update([prev, r.id, r.actorId ?? "", r.verb, r.summary, r.createdAt.toISOString()].join("|"))
      .digest("hex");
    const b = { n: i + 1, hash, prev, summary: r.summary, at: r.createdAt, verb: r.verb };
    prev = hash;
    return b;
  });
  return { head: prev, length: blocks.length, blocks: blocks.slice(-limit).reverse() };
}
