"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { siteContent } from "@/db/schema";
import type { ActionState } from "@/lib/action";
import { logActivity } from "@/lib/activity";
import { CONTENT_KEYS, type ContentKey } from "@/lib/content";
import { safeNext } from "@/lib/people";
import { getCurrentUser, isSteward } from "@/lib/session";
import { str } from "@/lib/utils";

export async function saveContent(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!isSteward(user)) return { error: "Only organisers can edit this text." };
  const key = str(fd.get("key")) as ContentKey;
  if (!CONTENT_KEYS.includes(key)) return { error: "Unknown text block." };
  const title = str(fd.get("title")).slice(0, 160);
  const body = str(fd.get("body")).slice(0, 8000);
  if (title.length < 2 || body.length < 10) return { error: "Add a title and some text." };
  await db
    .insert(siteContent)
    .values({ key, title, body, updatedById: user!.id })
    .onConflictDoUpdate({ target: siteContent.key, set: { title, body, updatedById: user!.id, updatedAt: new Date() } });
  const path = safeNext(fd.get("path"), "/");
  await logActivity({ actorId: user!.id, verb: "edited", targetType: "document", targetId: key, summary: `edited “${title}”`, href: path });
  revalidatePath(path);
  return { ok: true, message: "Saved." };
}
