import "server-only";
import { creditedHandle, creditedName, publicName } from "@/lib/privacy";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { challenges, conversations, groupMembers, projectUpdates, projects, themes, users } from "@/db/schema";
import type { ProjectKind, ProjectStage } from "@/db/schema";

export const PROJECT_STAGES = ["idea", "prototype", "pilot", "continuing", "archived"] as const;
export const PROJECT_KINDS = ["project", "prototype", "idea", "presentation", "documentation", "initiative"] as const;
export const KIND_LABEL: Record<(typeof PROJECT_KINDS)[number], string> = {
  project: "Project",
  prototype: "Prototype",
  idea: "Idea",
  presentation: "Presentation",
  documentation: "Documentation",
  initiative: "Follow-up initiative",
};
export type Project = typeof projects.$inferSelect;

export async function getProjects(f: { stage?: ProjectStage; kind?: ProjectKind; themeId?: string } = {}) {
  const conds = [
    f.stage ? eq(projects.stage, f.stage) : undefined,
    f.kind ? eq(projects.kind, f.kind) : undefined,
    f.themeId ? eq(projects.themeId, f.themeId) : undefined,
  ].filter(Boolean);
  return db.select().from(projects).where(and(...conds)).orderBy(desc(projects.updatedAt));
}

export async function getProject(slug: string) {
  const [p] = await db.select().from(projects).where(eq(projects.slug, slug)).limit(1);
  if (!p) return null;
  const [creator] = p.createdById ? await db.select({ name: publicName, handle: users.handle }).from(users).where(eq(users.id, p.createdById)).limit(1) : [];
  const [challenge] = p.challengeId ? await db.select({ slug: challenges.slug, title: challenges.title }).from(challenges).where(eq(challenges.id, p.challengeId)).limit(1) : [];
  const [theme] = p.themeId ? await db.select({ slug: themes.slug, title: themes.title }).from(themes).where(eq(themes.id, p.themeId)).limit(1) : [];
  const [conversation] = p.conversationId ? await db.select({ id: conversations.id, title: conversations.title }).from(conversations).where(eq(conversations.id, p.conversationId)).limit(1) : [];
  return { project: p, creator: creator ?? null, challenge: challenge ?? null, theme: theme ?? null, conversation: conversation ?? null };
}

export async function getProjectUpdates(projectId: string) {
  return db
    .select({ update: projectUpdates, author: { name: publicName, handle: users.handle, avatarSeed: users.avatarSeed } })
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
