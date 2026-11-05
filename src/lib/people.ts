import "server-only";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { activity, groupMembers, groups, proposals, tasks, users, PARTICIPATION_ROLES } from "@/db/schema";
import { str, optStr, parseList } from "@/lib/utils";

export type PublicPerson = Pick<
  typeof users.$inferSelect,
  | "id" | "name" | "handle" | "headline" | "location" | "organisation" | "participationRoles" | "disciplines"
  | "skills" | "interests" | "avatarSeed" | "lookingForTeam" | "createdAt"
>;

const publicCols = {
  id: users.id,
  name: users.name,
  handle: users.handle,
  headline: users.headline,
  location: users.location,
  organisation: users.organisation,
  participationRoles: users.participationRoles,
  disciplines: users.disciplines,
  skills: users.skills,
  interests: users.interests,
  avatarSeed: users.avatarSeed,
  lookingForTeam: users.lookingForTeam,
  createdAt: users.createdAt,
};

export async function listPeople(f: { q?: string; role?: string; discipline?: string; team?: boolean }) {
  const conds: SQL[] = [eq(users.isPublic, true)];
  if (f.q) {
    const like = `%${f.q}%`;
    conds.push(
      or(ilike(users.name, like), ilike(users.headline, like), sql`${users.skills}::text ilike ${like}`, sql`${users.interests}::text ilike ${like}`)!,
    );
  }
  if (f.role) conds.push(sql`${users.participationRoles} @> ${JSON.stringify([f.role])}::jsonb`);
  if (f.discipline) conds.push(sql`${users.disciplines} @> ${JSON.stringify([f.discipline])}::jsonb`);
  if (f.team) conds.push(eq(users.lookingForTeam, true));
  return db.select(publicCols).from(users).where(and(...conds)).orderBy(desc(users.createdAt)).limit(200);
}

export async function peopleStats() {
  const all = await db
    .select({ roles: users.participationRoles, skills: users.skills, disciplines: users.disciplines, isPublic: users.isPublic, team: users.lookingForTeam })
    .from(users);
  const roleCounts = Object.fromEntries(PARTICIPATION_ROLES.map((r) => [r, 0])) as Record<string, number>;
  const skillCounts = new Map<string, { label: string; n: number }>();
  const discCounts = new Map<string, number>();
  let team = 0;
  for (const u of all) {
    for (const r of u.roles ?? []) roleCounts[r] = (roleCounts[r] ?? 0) + 1;
    for (const d of u.disciplines ?? []) discCounts.set(d, (discCounts.get(d) ?? 0) + 1);
    if (u.team) team++;
    if (!u.isPublic) continue;
    for (const s of u.skills ?? []) {
      const k = s.toLowerCase();
      const cur = skillCounts.get(k);
      if (cur) cur.n++;
      else skillCounts.set(k, { label: s, n: 1 });
    }
  }
  return {
    total: all.length,
    lookingForTeam: team,
    roleCounts,
    topSkills: [...skillCounts.values()].sort((a, b) => b.n - a.n).slice(0, 18),
    disciplines: [...discCounts.entries()].sort((a, b) => b[1] - a[1]),
  };
}

export async function getPersonByHandle(handle: string) {
  const [u] = await db.select().from(users).where(eq(users.handle, handle)).limit(1);
  return u ?? null;
}

export async function groupsForUser(userId: string) {
  return db
    .select({ id: groups.id, slug: groups.slug, name: groups.name, kind: groups.kind, status: groups.status, role: groupMembers.role })
    .from(groupMembers)
    .innerJoin(groups, eq(groupMembers.groupId, groups.id))
    .where(eq(groupMembers.userId, userId))
    .orderBy(groups.name);
}

export async function tasksForUser(userId: string) {
  return db
    .select({ id: tasks.id, title: tasks.title, status: tasks.status, priority: tasks.priority, dueDate: tasks.dueDate })
    .from(tasks)
    .where(eq(tasks.assigneeId, userId))
    .orderBy(desc(tasks.updatedAt))
    .limit(30);
}

export async function proposalsByUser(userId: string) {
  return db
    .select({ id: proposals.id, number: proposals.number, title: proposals.title, status: proposals.status, createdAt: proposals.createdAt })
    .from(proposals)
    .where(eq(proposals.authorId, userId))
    .orderBy(desc(proposals.createdAt))
    .limit(30);
}

export async function activityForUser(userId: string, limit = 15) {
  return db.select().from(activity).where(eq(activity.actorId, userId)).orderBy(desc(activity.createdAt)).limit(limit);
}

/** Parse the shared profile fields from a form. */
export function parseProfile(fd: FormData) {
  const roles = fd.getAll("participationRoles").map(String).filter((r) => (PARTICIPATION_ROLES as readonly string[]).includes(r));
  return {
    headline: optStr(fd.get("headline"))?.slice(0, 160) ?? null,
    bio: optStr(fd.get("bio")),
    location: optStr(fd.get("location")),
    organisation: optStr(fd.get("organisation")),
    participationRoles: roles as (typeof PARTICIPATION_ROLES)[number][],
    disciplines: fd.getAll("disciplines").map(String).slice(0, 16),
    skills: parseList(fd.get("skills")),
    interests: parseList(fd.get("interests")),
    offer: optStr(fd.get("offer")),
    motivation: optStr(fd.get("motivation")),
    availability: optStr(fd.get("availability")),
    lookingForTeam: fd.get("lookingForTeam") === "on",
  };
}

export function safeNext(next: FormDataEntryValue | string | null | undefined, fallback: string) {
  const n = typeof next === "string" ? str(next) : "";
  return n.startsWith("/") && !n.startsWith("//") ? n : fallback;
}
