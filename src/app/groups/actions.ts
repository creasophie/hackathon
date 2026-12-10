"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { groupMembers, groups, themes, type GroupKind } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import type { ActionState } from "@/lib/action";
import { optInt, optStr, optUuid, str, uniqueSlug } from "@/lib/utils";

export async function createGroup(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to start a group." };
  const name = str(fd.get("name"));
  const purpose = str(fd.get("purpose"));
  const kind = str(fd.get("kind")) as GroupKind;
  const fieldErrors: Record<string, string> = {};
  if (name.length < 3) fieldErrors.name = "Name needs at least 3 characters.";
  if (purpose.length < 10) fieldErrors.purpose = "Describe the purpose in at least 10 characters.";
  if (kind !== "working_group" && kind !== "hackathon_team") fieldErrors.kind = "Choose a kind.";
  if (Object.keys(fieldErrors).length) return { error: "Please check the form.", fieldErrors };
  let themeId = optUuid(fd.get("themeId"));
  if (themeId && !(await db.$count(themes, eq(themes.id, themeId)))) themeId = null;
  const slug = uniqueSlug(name);
  const [g] = await db
    .insert(groups)
    .values({
      slug,
      name,
      purpose,
      kind,
      description: optStr(fd.get("description")),
      lookingFor: optStr(fd.get("lookingFor")),
      maxMembers: optInt(fd.get("maxMembers")),
      workstreamId: optUuid(fd.get("workstreamId")),
      themeId,
      createdById: user.id,
    })
    .returning();
  await db.insert(groupMembers).values({ groupId: g.id, userId: user.id, role: "lead" }).onConflictDoNothing();
  await logActivity({ actorId: user.id, verb: "started", targetType: "group", targetId: g.id, summary: `started ${kind === "hackathon_team" ? "team" : "working group"} “${name}”`, href: `/groups/${slug}` });
  revalidatePath("/groups", "layout");
  revalidatePath("/organise", "layout");
  revalidatePath("/themes", "layout");
  return { ok: true, message: `“${name}” is live.`, id: slug };
}

export async function joinGroup(fd: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  const id = str(fd.get("id"));
  const [g] = await db.select().from(groups).where(eq(groups.id, id)).limit(1);
  if (!g || g.status === "closed") return;
  if (g.maxMembers) {
    const count = await db.$count(groupMembers, eq(groupMembers.groupId, id));
    if (count >= g.maxMembers) return;
  }
  await db.insert(groupMembers).values({ groupId: id, userId: user.id }).onConflictDoNothing();
  await logActivity({ actorId: user.id, verb: "joined", targetType: "group", targetId: id, summary: `joined “${g.name}”`, href: `/groups/${g.slug}` });
  revalidatePath("/groups", "layout");
}

export async function leaveGroup(fd: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  const id = str(fd.get("id"));
  const [g] = await db.select().from(groups).where(eq(groups.id, id)).limit(1);
  if (!g) return;
  await db.delete(groupMembers).where(and(eq(groupMembers.groupId, id), eq(groupMembers.userId, user.id)));
  await logActivity({ actorId: user.id, verb: "left", targetType: "group", targetId: id, summary: `left “${g.name}”`, href: `/groups/${g.slug}` });
  revalidatePath("/groups", "layout");
}
