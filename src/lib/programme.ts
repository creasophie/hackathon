import "server-only";
import { creditedHandle, creditedName, themeCreditedHandle, themeCreditedName } from "@/lib/privacy";
import { and, asc, desc, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import { challenges, conversations, groups, programmeSessions, projects, speakers, themeSpeakers, themes, users } from "@/db/schema";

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

/** Every theme with who shared it, for the themes overview (organisers see parked ones too). */
export async function getThemesWithSubmitter() {
  return db
    .select({ theme: themes, submitter: { name: themeCreditedName, handle: themeCreditedHandle } })
    .from(themes)
    .leftJoin(users, eq(users.id, themes.proposedById))
    .orderBy(asc(themes.sortOrder), desc(themes.createdAt));
}

export type ThemeRow = Awaited<ReturnType<typeof getThemesWithSubmitter>>[number];

/** Experts linked to themes, keyed by theme id. */
export async function getThemeExperts(themeIds: string[]) {
  const map = new Map<string, { id: string; name: string; status: string }[]>();
  if (themeIds.length === 0) return map;
  const rows = await db
    .select({ themeId: themeSpeakers.themeId, id: speakers.id, name: speakers.name, status: speakers.status })
    .from(themeSpeakers)
    .innerJoin(speakers, eq(speakers.id, themeSpeakers.speakerId))
    .where(inArray(themeSpeakers.themeId, themeIds))
    .orderBy(asc(speakers.name));
  for (const r of rows) map.set(r.themeId, [...(map.get(r.themeId) ?? []), { id: r.id, name: r.name, status: r.status }]);
  return map;
}

/** Everything connected to one theme: subthemes, experts, groups, Lab conversations, results. */
export async function getThemeConnections(themeId: string) {
  const [subthemes, experts, teams, talks, results] = await Promise.all([
    db.select().from(themes).where(and(eq(themes.parentId, themeId), ne(themes.status, "archived"))).orderBy(desc(themes.createdAt)),
    db
      .select({ id: speakers.id, name: speakers.name, expertise: speakers.expertise, status: speakers.status })
      .from(themeSpeakers)
      .innerJoin(speakers, eq(speakers.id, themeSpeakers.speakerId))
      .where(eq(themeSpeakers.themeId, themeId)),
    db.select({ id: groups.id, slug: groups.slug, name: groups.name, status: groups.status }).from(groups).where(eq(groups.themeId, themeId)),
    db.select({ id: conversations.id, title: conversations.title, stage: conversations.stage }).from(conversations).where(eq(conversations.themeId, themeId)).orderBy(desc(conversations.createdAt)),
    db.select({ id: projects.id, slug: projects.slug, title: projects.title, kind: projects.kind }).from(projects).where(eq(projects.themeId, themeId)).orderBy(desc(projects.updatedAt)),
  ]);
  return { subthemes, experts, teams, talks, results };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getThemeById(id: string) {
  if (!UUID.test(id)) return null;
  const [t] = await db.select().from(themes).where(eq(themes.id, id)).limit(1);
  return t ?? null;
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

export async function getSpeaker(id: string) {
  const [row] = await db
    .select({ speaker: speakers, suggestedBy: { name: creditedName, handle: creditedHandle } })
    .from(speakers)
    .leftJoin(users, eq(users.id, speakers.suggestedById))
    .where(eq(speakers.id, id))
    .limit(1);
  return row ?? null;
}

/** Themes an expert is linked to. */
export async function getExpertThemes(speakerId: string) {
  return db
    .select({ id: themes.id, slug: themes.slug, title: themes.title, status: themes.status, parentId: themes.parentId })
    .from(themeSpeakers)
    .innerJoin(themes, eq(themes.id, themeSpeakers.themeId))
    .where(eq(themeSpeakers.speakerId, speakerId));
}

/** Theme titles per expert, for the experts overview. */
export async function getExpertThemeTitles() {
  const rows = await db
    .select({ speakerId: themeSpeakers.speakerId, title: themes.title })
    .from(themeSpeakers)
    .innerJoin(themes, eq(themes.id, themeSpeakers.themeId));
  const map = new Map<string, string[]>();
  for (const r of rows) map.set(r.speakerId, [...(map.get(r.speakerId) ?? []), r.title]);
  return map;
}

export async function getSpeakers() {
  return db
    .select({ speaker: speakers, suggestedBy: { name: creditedName, handle: creditedHandle } })
    .from(speakers)
    .leftJoin(users, eq(users.id, speakers.suggestedById))
    .orderBy(desc(speakers.createdAt));
}

export async function getSessions() {
  return db.select().from(programmeSessions).orderBy(asc(programmeSessions.day), asc(programmeSessions.startTime), desc(programmeSessions.createdAt));
}
