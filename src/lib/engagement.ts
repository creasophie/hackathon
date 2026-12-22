import "server-only";
import { creditedHandle, creditedName, publicName } from "@/lib/privacy";
import { and, asc, count, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { comments, upvotes, users } from "@/db/schema";
import type { TargetType } from "@/db/schema";

export async function getComments(targetType: TargetType, targetId: string) {
  return db
    .select({
      id: comments.id,
      body: comments.body,
      parentId: comments.parentId,
      createdAt: comments.createdAt,
      author: { id: users.id, name: publicName, handle: users.handle, avatarSeed: users.avatarSeed },
    })
    .from(comments)
    .innerJoin(users, eq(users.id, comments.authorId))
    .where(and(eq(comments.targetType, targetType), eq(comments.targetId, targetId)))
    .orderBy(asc(comments.createdAt));
}

export type CommentWithAuthor = Awaited<ReturnType<typeof getComments>>[number];

/** Upvote counts for many targets of one type, plus which ones the viewer upvoted. */
export async function getUpvotes(targetType: TargetType, targetIds: string[], viewerId?: string | null) {
  const counts = new Map<string, number>();
  const mine = new Set<string>();
  if (targetIds.length === 0) return { counts, mine };
  const rows = await db
    .select({ targetId: upvotes.targetId, n: count() })
    .from(upvotes)
    .where(and(eq(upvotes.targetType, targetType), inArray(upvotes.targetId, targetIds)))
    .groupBy(upvotes.targetId);
  for (const r of rows) counts.set(r.targetId, Number(r.n));
  if (viewerId) {
    const own = await db
      .select({ targetId: upvotes.targetId })
      .from(upvotes)
      .where(and(eq(upvotes.targetType, targetType), eq(upvotes.userId, viewerId), inArray(upvotes.targetId, targetIds)));
    for (const r of own) mine.add(r.targetId);
  }
  return { counts, mine };
}

export async function getCommentCounts(targetType: TargetType, targetIds: string[]) {
  const counts = new Map<string, number>();
  if (targetIds.length === 0) return counts;
  const rows = await db
    .select({ targetId: comments.targetId, n: count() })
    .from(comments)
    .where(and(eq(comments.targetType, targetType), inArray(comments.targetId, targetIds)))
    .groupBy(comments.targetId);
  for (const r of rows) counts.set(r.targetId, Number(r.n));
  return counts;
}
