import "server-only";
import { creditedHandle, creditedName, publicName } from "@/lib/privacy";
import { and, asc, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { conversations, directions, groupMembers, groups, speakers, themeSpeakers, themes, users } from "@/db/schema";
import type { CurrentUser } from "@/lib/session";
import { isSteward } from "@/lib/session";
import type { LabContext } from "@/lib/ai";

export type Conversation = typeof conversations.$inferSelect;
export type Direction = typeof directions.$inferSelect;

export async function listConversations() {
  return db
    .select({
      c: conversations,
      theme: { slug: themes.slug, title: themes.title },
      group: { slug: groups.slug, name: groups.name },
      author: { name: publicName },
    })
    .from(conversations)
    .leftJoin(themes, eq(themes.id, conversations.themeId))
    .leftJoin(groups, eq(groups.id, conversations.groupId))
    .leftJoin(users, eq(users.id, conversations.createdById))
    .orderBy(desc(conversations.updatedAt))
    .limit(200);
}

export async function getConversation(id: string) {
  const [row] = await db
    .select({
      c: conversations,
      theme: { id: themes.id, slug: themes.slug, title: themes.title },
      group: { id: groups.id, slug: groups.slug, name: groups.name },
      author: { name: publicName, handle: users.handle },
    })
    .from(conversations)
    .leftJoin(themes, eq(themes.id, conversations.themeId))
    .leftJoin(groups, eq(groups.id, conversations.groupId))
    .leftJoin(users, eq(users.id, conversations.createdById))
    .where(eq(conversations.id, id))
    .limit(1);
  return row ?? null;
}

export async function getDirections(conversationId: string) {
  return db.select().from(directions).where(eq(directions.conversationId, conversationId)).orderBy(asc(directions.createdAt));
}

/** The person who started it, members of its group, and organisers may edit; everyone signed in may discuss and support. */
export async function canEditConversation(c: Pick<Conversation, "createdById" | "groupId">, user: CurrentUser | null) {
  if (!user) return false;
  if (isSteward(user) || c.createdById === user.id) return true;
  if (!c.groupId) return false;
  const [m] = await db
    .select({ userId: groupMembers.userId })
    .from(groupMembers)
    .where(and(eq(groupMembers.groupId, c.groupId), eq(groupMembers.userId, user.id)))
    .limit(1);
  return !!m;
}

/** Everything the assistant may use: the transcript, the group's aims, the theme and its experts' context. */
export async function buildLabContext(c: Conversation): Promise<LabContext> {
  const [theme] = c.themeId ? await db.select().from(themes).where(eq(themes.id, c.themeId)).limit(1) : [];
  const [subs, experts, existing] = await Promise.all([
    theme ? db.select({ title: themes.title }).from(themes).where(and(eq(themes.parentId, theme.id), ne(themes.status, "archived"))) : [],
    theme
      ? db
          .select({ name: speakers.name, expertise: speakers.expertise, context: speakers.context })
          .from(themeSpeakers)
          .innerJoin(speakers, eq(speakers.id, themeSpeakers.speakerId))
          .where(eq(themeSpeakers.themeId, theme.id))
      : [],
    db.select({ title: directions.title }).from(directions).where(eq(directions.conversationId, c.id)),
  ]);
  return {
    title: c.title,
    stage: c.stage,
    objectives: c.objectives,
    transcript: c.transcript,
    theme: theme ? { title: theme.title, description: theme.description, subthemes: subs.map((s) => s.title) } : null,
    experts,
    existingDirections: existing.map((d) => d.title),
  };
}
