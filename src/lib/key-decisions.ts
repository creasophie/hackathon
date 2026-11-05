import "server-only";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { keyDecisions } from "@/db/schema";

export type KeyDecision = typeof keyDecisions.$inferSelect;

/** All foundational, community-decided facts (date, venue, format…), in display order. */
export async function getKeyDecisions(): Promise<KeyDecision[]> {
  return db.select().from(keyDecisions).orderBy(asc(keyDecisions.sortOrder));
}

/** Map of key → decision for quick lookup, e.g. kd.date.value. */
export async function getKeyDecisionMap(): Promise<Record<string, KeyDecision>> {
  const rows = await getKeyDecisions();
  return Object.fromEntries(rows.map((r) => [r.key, r]));
}
