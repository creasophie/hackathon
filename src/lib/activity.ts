import "server-only";
import { db } from "@/db";
import { activity } from "@/db/schema";
import type { TargetType } from "@/db/schema";

/** Record a mutation in the public activity log. Never throws. */
export async function logActivity(entry: {
  actorId: string | null;
  verb: string; // e.g. "created", "joined", "voted on", "decided"
  targetType: TargetType | "user" | "key_decision" | "budget" | "contribution" | "requirement" | "poll";
  targetId?: string | null;
  summary: string; // human sentence, e.g. "proposed “Hold the hackathon on 15–17 January”"
  href?: string | null;
}) {
  try {
    await db.insert(activity).values({
      actorId: entry.actorId,
      verb: entry.verb,
      targetType: entry.targetType,
      targetId: entry.targetId ?? null,
      summary: entry.summary,
      href: entry.href ?? null,
    });
  } catch (e) {
    console.error("logActivity failed", e);
  }
}
