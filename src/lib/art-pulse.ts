import "server-only";
import { creditedHandle, creditedName, publicName } from "@/lib/privacy";
import { count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { activity, groups, ideas, proposals, tasks, users } from "@/db/schema";

async function safe<T>(p: Promise<T>, fallback: T): Promise<T> {
  try {
    return await p;
  } catch {
    return fallback;
  }
}

const n = (rows: { c: number }[]) => Number(rows[0]?.c ?? 0);

/** Real, live counts for the homepage pulse. Never throws. */
export async function getPulse() {
  const [u, g, t, td, p, i] = await Promise.all([
    safe(db.select({ c: count() }).from(users), []),
    safe(db.select({ c: count() }).from(groups), []),
    safe(db.select({ c: count() }).from(tasks), []),
    safe(db.select({ c: count() }).from(tasks).where(eq(tasks.status, "done")), []),
    safe(db.select({ c: count() }).from(proposals), []),
    safe(db.select({ c: count() }).from(ideas), []),
  ]);
  return { users: n(u), groups: n(g), tasks: n(t), tasksDone: n(td), proposals: n(p), ideas: n(i) };
}

export type ActivityRow = {
  id: string;
  verb: string;
  targetType: string;
  summary: string;
  href: string | null;
  createdAt: Date;
  actorName: string | null;
  actorHandle: string | null;
  actorSeed: string | null;
};

export async function getRecentActivity(limit = 8): Promise<ActivityRow[]> {
  return safe(
    db
      .select({
        id: activity.id,
        verb: activity.verb,
        targetType: activity.targetType,
        summary: activity.summary,
        href: activity.href,
        createdAt: activity.createdAt,
        actorName: publicName,
        actorHandle: users.handle,
        actorSeed: users.avatarSeed,
      })
      .from(activity)
      .leftJoin(users, eq(activity.actorId, users.id))
      .orderBy(desc(activity.createdAt))
      .limit(limit),
    [] as ActivityRow[],
  );
}
