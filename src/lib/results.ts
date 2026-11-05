import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { challenges, groupMembers, projectUpdates, projects, users } from "@/db/schema";
import type { ProjectStage } from "@/db/schema";

export const PROJECT_STAGES = ["idea", "prototype", "pilot", "continuing", "archived"] as const;
export type Project = typeof projects.$inferSelect;

export async function getProjects(stage?: ProjectStage) {
  const base = db.select().from(projects);
  return stage ? base.where(eq(projects.stage, stage)).orderBy(desc(projects.updatedAt)) : base.orderBy(desc(projects.updatedAt));
}

export async function getProject(slug: string) {
  const [p] = await db.select().from(projects).where(eq(projects.slug, slug)).limit(1);
  if (!p) return null;
  const [creator] = p.createdById ? await db.select({ name: users.name, handle: users.handle }).from(users).where(eq(users.id, p.createdById)).limit(1) : [];
  const [challenge] = p.challengeId ? await db.select({ slug: challenges.slug, title: challenges.title }).from(challenges).where(eq(challenges.id, p.challengeId)).limit(1) : [];
  return { project: p, creator: creator ?? null, challenge: challenge ?? null };
}

export async function getProjectUpdates(projectId: string) {
  return db
    .select({ update: projectUpdates, author: { name: users.name, handle: users.handle, avatarSeed: users.avatarSeed } })
    .from(projectUpdates)
    .leftJoin(users, eq(users.id, projectUpdates.authorId))
    .where(eq(projectUpdates.projectId, projectId))
    .orderBy(desc(projectUpdates.createdAt));
}

/** Creator, stewards, or members of the linked team may post updates. */
export async function canEditProject(p: Project, user: { id: string; platformRole: string } | null) {
  if (!user) return false;
  if (p.createdById === user.id || user.platformRole === "steward" || user.platformRole === "admin") return true;
  if (!p.groupId) return false;
  const rows = await db.select({ userId: groupMembers.userId }).from(groupMembers).where(eq(groupMembers.groupId, p.groupId));
  return rows.some((r) => r.userId === user.id);
}
