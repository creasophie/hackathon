import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { activity, groupMembers, groups, proposals, tasks, themes, users } from "@/db/schema";
import { DISCIPLINES, PARTICIPATION_ROLES, normalizeDisciplines, type Discipline, type ParticipationRole } from "@/lib/taxonomy";
import { str, optStr } from "@/lib/utils";
import { ANONYMOUS } from "@/lib/privacy";

export type PublicPerson = {
  id: string;
  name: string;
  handle: string;
  organisation: string | null;
  participationRoles: ParticipationRole[];
  disciplines: Discipline[];
  offer: string | null;
  avatarSeed: string;
  createdAt: Date;
  /** Expertise only: the name is "Anonymous" and no organisation is shown. */
  anonymous: boolean;
};

/**
 * Everyone who chose to be visible, with disciplines folded into the current list.
 * The community is small (invitation-based), so filtering happens in memory.
 */
export async function getCommunity(): Promise<PublicPerson[]> {
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      handle: users.handle,
      organisation: users.organisation,
      participationRoles: users.participationRoles,
      disciplines: users.disciplines,
      offer: users.offer,
      avatarSeed: users.avatarSeed,
      createdAt: users.createdAt,
      showName: users.showName,
    })
    .from(users)
    .where(eq(users.isPublic, true))
    .orderBy(desc(users.createdAt))
    .limit(1000);
  return rows.map(({ showName, ...r }) => ({
    ...r,
    name: showName ? r.name : ANONYMOUS,
    organisation: showName ? r.organisation : null,
    anonymous: !showName,
    disciplines: normalizeDisciplines(r.disciplines),
  }));
}

export function filterPeople(people: PublicPerson[], f: { q?: string; role?: string; discipline?: string }) {
  const q = f.q?.toLowerCase();
  return people.filter(
    (p) =>
      (!f.role || p.participationRoles.includes(f.role as ParticipationRole)) &&
      (!f.discipline || p.disciplines.includes(f.discipline as Discipline)) &&
      (!q || [p.name, p.organisation, p.offer].some((v) => v?.toLowerCase().includes(q))),
  );
}

/** Totals across the whole community (including people hidden from the map), never naming anyone. */
export async function peopleStats() {
  const all = await db.select({ roles: users.participationRoles, disciplines: users.disciplines }).from(users);
  const roleCounts = Object.fromEntries(PARTICIPATION_ROLES.map((r) => [r, 0])) as Record<ParticipationRole, number>;
  const disciplineCounts = Object.fromEntries(DISCIPLINES.map((d) => [d, 0])) as Record<Discipline, number>;
  let unspecified = 0;
  for (const u of all) {
    for (const r of u.roles ?? []) if (r in roleCounts) roleCounts[r]++;
    const ds = normalizeDisciplines(u.disciplines);
    if (ds.length === 0) unspecified++;
    for (const d of ds) disciplineCounts[d]++;
  }
  return { total: all.length, roleCounts, disciplineCounts, unspecified };
}

/** Minimal public reference to a person (name + handle), for "shared by …" lines. Hidden profiles return null. */
export async function getPersonById(id: string) {
  const [u] = await db.select({ name: users.name, handle: users.handle, isPublic: users.isPublic, showName: users.showName }).from(users).where(eq(users.id, id)).limit(1);
  return u?.isPublic ? { ...u, name: u.showName ? u.name : ANONYMOUS } : null;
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

export async function themesByUser(userId: string) {
  return db
    .select({ id: themes.id, slug: themes.slug, title: themes.title, status: themes.status })
    .from(themes)
    .where(eq(themes.proposedById, userId))
    .orderBy(desc(themes.createdAt))
    .limit(20);
}

export async function activityForUser(userId: string, limit = 15) {
  return db.select().from(activity).where(eq(activity.actorId, userId)).orderBy(desc(activity.createdAt)).limit(limit);
}

/** Parse the (short) profile form. Older profile fields are left untouched in the database. */
export function parseProfile(fd: FormData) {
  const roles = fd.getAll("participationRoles").map(String).filter((r): r is ParticipationRole => (PARTICIPATION_ROLES as readonly string[]).includes(r));
  return {
    organisation: optStr(fd.get("organisation"))?.slice(0, 120) ?? null,
    participationRoles: [...new Set(roles)],
    disciplines: normalizeDisciplines(fd.getAll("disciplines").map(String)),
    offer: optStr(fd.get("offer"))?.slice(0, 600) ?? null,
  };
}

/** How the person wants to appear and be credited. "name" shows the name with the expertise; "expertise" hides the name. */
export function parsePrivacy(fd: FormData) {
  return {
    showName: fd.get("display") !== "expertise",
    creditIdeas: fd.get("creditIdeas") === "on",
  };
}

/** Field errors shared by registration and profile editing. */
export function profileErrors(p: ReturnType<typeof parseProfile>) {
  const e: Record<string, string> = {};
  if (p.participationRoles.length === 0) e.participationRoles = "Pick at least one way to take part.";
  return e;
}

export function safeNext(next: FormDataEntryValue | string | null | undefined, fallback: string) {
  const n = typeof next === "string" ? str(next) : "";
  return n.startsWith("/") && !n.startsWith("//") ? n : fallback;
}
