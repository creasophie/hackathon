import "server-only";
import { asc, desc, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import { challenges, groups, programmeSessions, speakers, themes, users } from "@/db/schema";

export type Theme = typeof themes.$inferSelect;
export type Challenge = typeof challenges.$inferSelect;
export type Speaker = typeof speakers.$inferSelect;
export type ProgrammeSession = typeof programmeSessions.$inferSelect;

export const SESSION_KINDS = ["keynote", "talk", "workshop", "hacking", "demo", "panel", "social", "ceremony"] as const;
export const SPEAKER_STATUSES = ["suggested", "contacted", "confirmed", "declined"] as const;
export const CHALLENGE_STATUSES = ["draft", "open", "in_progress", "closed"] as const;

export async function getThemes(opts: { includeArchived?: boolean } = {}) {
  const q = db.select().from(themes);
  const rows = opts.includeArchived ? await q.orderBy(asc(themes.sortOrder)) : await q.where(ne(themes.status, "archived")).orderBy(asc(themes.sortOrder));
  return rows;
}

export async function getTheme(slug: string) {
  const [t] = await db.select().from(themes).where(eq(themes.slug, slug)).limit(1);
  return t ?? null;
}

export async function getChallenges(opts: { themeId?: string } = {}) {
  const base = db
    .select({ challenge: challenges, theme: { slug: themes.slug, title: themes.title } })
    .from(challenges)
    .leftJoin(themes, eq(themes.id, challenges.themeId));
  const rows = opts.themeId
    ? await base.where(eq(challenges.themeId, opts.themeId)).orderBy(desc(challenges.createdAt))
    : await base.orderBy(desc(challenges.createdAt));
  return rows;
}

export async function getChallenge(slug: string) {
  const [row] = await db
    .select({ challenge: challenges, theme: { slug: themes.slug, title: themes.title } })
    .from(challenges)
    .leftJoin(themes, eq(themes.id, challenges.themeId))
    .where(eq(challenges.slug, slug))
    .limit(1);
  return row ?? null;
}

export async function getChallengeTeams(challengeId: string) {
  return db.select().from(groups).where(eq(groups.challengeId, challengeId)).orderBy(desc(groups.createdAt));
}

export async function getChallengesByIds(ids: string[]) {
  if (ids.length === 0) return [];
  return db.select({ id: challenges.id, slug: challenges.slug, title: challenges.title }).from(challenges).where(inArray(challenges.id, ids));
}

export async function getSpeakers() {
  return db
    .select({ speaker: speakers, suggestedBy: { name: users.name, handle: users.handle } })
    .from(speakers)
    .leftJoin(users, eq(users.id, speakers.suggestedById))
    .orderBy(desc(speakers.createdAt));
}

export async function getSessions() {
  return db.select().from(programmeSessions).orderBy(asc(programmeSessions.day), asc(programmeSessions.startTime), desc(programmeSessions.createdAt));
}
