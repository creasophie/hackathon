"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { comments, upvotes } from "@/db/schema";
import { TARGET_TYPES, type TargetType } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import type { ActionState } from "@/lib/action";

export async function addComment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to join the discussion." };
  const targetType = String(formData.get("targetType")) as TargetType;
  if (!TARGET_TYPES.includes(targetType)) return { error: "Unknown discussion." };
  const targetId = String(formData.get("targetId"));
  const path = String(formData.get("path") || "/");
  const parentId = (formData.get("parentId") as string) || null;
  const body = String(formData.get("body") ?? "").trim();
  if (body.length < 2) return { error: "Write a little more." };
  if (body.length > 5000) return { error: "Please keep comments under 5000 characters." };
  const [row] = await db
    .insert(comments)
    .values({ targetType, targetId, authorId: user.id, body, parentId })
    .returning({ id: comments.id });
  await logActivity({
    actorId: user.id,
    verb: "commented on",
    targetType,
    targetId,
    summary: `commented: “${body.slice(0, 90)}${body.length > 90 ? "…" : ""}”`,
    href: path,
  });
  revalidatePath(path);
  return { ok: true, id: row.id };
}

export async function deleteComment(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  const id = String(formData.get("id"));
  const path = String(formData.get("path") || "/");
  await db.delete(comments).where(and(eq(comments.id, id), eq(comments.authorId, user.id)));
  revalidatePath(path);
}

export async function toggleUpvote(input: { targetType: TargetType; targetId: string; path: string }) {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to vote." as const };
  const where = and(
    eq(upvotes.targetType, input.targetType),
    eq(upvotes.targetId, input.targetId),
    eq(upvotes.userId, user.id),
  );
  const existing = await db.select().from(upvotes).where(where).limit(1);
  if (existing.length) {
    await db.delete(upvotes).where(where);
  } else {
    await db.insert(upvotes).values({ targetType: input.targetType, targetId: input.targetId, userId: user.id });
  }
  revalidatePath(input.path);
  return { upvoted: existing.length === 0 };
}
