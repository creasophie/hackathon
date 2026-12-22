import "server-only";
import { creditedHandle, creditedName, publicName } from "@/lib/privacy";
import { and, asc, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  calendarEvents,
  documentRevisions,
  documents,
  groupMembers,
  groups,
  milestones,
  tasks,
  users,
  workstreams,
  type GroupKind,
  type TaskStatus,
} from "@/db/schema";
import { normalizeDisciplines, type Discipline } from "@/lib/taxonomy";

export const TASK_STATUSES: TaskStatus[] = ["todo", "doing", "review", "done"];
export const TASK_PRIORITIES = ["low", "normal", "high", "critical"] as const;
export const MILESTONE_STATUSES = ["upcoming", "at_risk", "done", "missed"] as const;
export const DOC_KINDS = ["guide", "minutes", "plan", "knowledge", "decision_record"] as const;

export type TaskRow = typeof tasks.$inferSelect & {
  assigneeName: string | null;
  workstreamTitle: string | null;
  workstreamSlug: string | null;
  milestoneTitle: string | null;
};

export async function getWorkstreams() {
  return db.select().from(workstreams).orderBy(asc(workstreams.sortOrder));
}

export async function getWorkstream(slug: string) {
  const [w] = await db.select().from(workstreams).where(eq(workstreams.slug, slug)).limit(1);
  return w ?? null;
}

export async function getTaskStats() {
  const rows = await db
    .select({
      workstreamId: tasks.workstreamId,
      total: sql<number>`count(*)::int`,
      done: sql<number>`count(*) filter (where ${tasks.status} = 'done')::int`,
    })
    .from(tasks)
    .groupBy(tasks.workstreamId);
  return new Map(rows.map((r) => [r.workstreamId, r]));
}

export async function getTasks(filter: { status?: string; workstreamId?: string; groupId?: string; assigneeId?: string } = {}) {
  const conds: SQL[] = [];
  if (filter.status) conds.push(eq(tasks.status, filter.status as TaskStatus));
  if (filter.workstreamId) conds.push(eq(tasks.workstreamId, filter.workstreamId));
  if (filter.groupId) conds.push(eq(tasks.groupId, filter.groupId));
  if (filter.assigneeId) conds.push(eq(tasks.assigneeId, filter.assigneeId));
  const rows = await db
    .select({
      task: tasks,
      assigneeName: publicName,
      workstreamTitle: workstreams.title,
      workstreamSlug: workstreams.slug,
      milestoneTitle: milestones.title,
    })
    .from(tasks)
    .leftJoin(users, eq(users.id, tasks.assigneeId))
    .leftJoin(workstreams, eq(workstreams.id, tasks.workstreamId))
    .leftJoin(milestones, eq(milestones.id, tasks.milestoneId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(asc(sql`coalesce(${tasks.dueDate}, '2999-01-01')`), desc(tasks.createdAt));
  return rows.map((r) => ({ ...r.task, assigneeName: r.assigneeName, workstreamTitle: r.workstreamTitle, workstreamSlug: r.workstreamSlug, milestoneTitle: r.milestoneTitle })) as TaskRow[];
}

export async function getMilestones(workstreamId?: string) {
  const rows = await db
    .select({ m: milestones, wsTitle: workstreams.title, wsSlug: workstreams.slug, wsAccent: workstreams.accent })
    .from(milestones)
    .leftJoin(workstreams, eq(workstreams.id, milestones.workstreamId))
    .where(workstreamId ? eq(milestones.workstreamId, workstreamId) : undefined)
    .orderBy(asc(milestones.dueDate));
  return rows.map((r) => ({ ...r.m, wsTitle: r.wsTitle, wsSlug: r.wsSlug, wsAccent: r.wsAccent }));
}

export async function getEvents(opts: { upcomingOnly?: boolean; limit?: number } = {}) {
  const rows = await db
    .select({ e: calendarEvents, wsTitle: workstreams.title, wsSlug: workstreams.slug })
    .from(calendarEvents)
    .leftJoin(workstreams, eq(workstreams.id, calendarEvents.workstreamId))
    .where(opts.upcomingOnly ? sql`${calendarEvents.startsAt} >= ${new Date().toISOString().slice(0, 10)}` : undefined)
    .orderBy(asc(calendarEvents.startsAt))
    .limit(opts.limit ?? 500);
  return rows.map((r) => ({ ...r.e, wsTitle: r.wsTitle, wsSlug: r.wsSlug }));
}

export async function getGroups(opts: { kind?: GroupKind; workstreamId?: string } = {}) {
  const conds: SQL[] = [];
  if (opts.kind) conds.push(eq(groups.kind, opts.kind));
  if (opts.workstreamId) conds.push(eq(groups.workstreamId, opts.workstreamId));
  const rows = await db
    .select({
      g: groups,
      wsTitle: workstreams.title,
      members: sql<number>`(select count(*)::int from group_members gm where gm.group_id = ${groups.id})`,
    })
    .from(groups)
    .leftJoin(workstreams, eq(workstreams.id, groups.workstreamId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(groups.createdAt));
  return rows.map((r) => ({ ...r.g, wsTitle: r.wsTitle, members: r.members }));
}

/** Per group: how many members bring each discipline. Shows at a glance how mixed a group is. */
export async function groupDisciplineMix(groupIds: string[]): Promise<Map<string, Map<Discipline, number>>> {
  const mix = new Map<string, Map<Discipline, number>>();
  if (!groupIds.length) return mix;
  const rows = await db
    .select({ groupId: groupMembers.groupId, disciplines: users.disciplines })
    .from(groupMembers)
    .innerJoin(users, eq(users.id, groupMembers.userId))
    .where(inArray(groupMembers.groupId, groupIds));
  for (const r of rows) {
    const m = mix.get(r.groupId) ?? new Map<Discipline, number>();
    for (const d of normalizeDisciplines(r.disciplines)) m.set(d, (m.get(d) ?? 0) + 1);
    mix.set(r.groupId, m);
  }
  return mix;
}

export async function getGroup(slug: string) {
  const [g] = await db.select().from(groups).where(eq(groups.slug, slug)).limit(1);
  if (!g) return null;
  const members = await db
    .select({ id: users.id, name: publicName, handle: users.handle, headline: users.headline, role: groupMembers.role })
    .from(groupMembers)
    .innerJoin(users, eq(users.id, groupMembers.userId))
    .where(eq(groupMembers.groupId, g.id))
    .orderBy(asc(groupMembers.createdAt));
  const ws = g.workstreamId ? (await db.select().from(workstreams).where(eq(workstreams.id, g.workstreamId)))[0] ?? null : null;
  return { ...g, members, workstream: ws };
}

export async function getDocuments(workstreamId?: string) {
  const rows = await db
    .select({ d: documents, wsTitle: workstreams.title, editor: publicName })
    .from(documents)
    .leftJoin(workstreams, eq(workstreams.id, documents.workstreamId))
    .leftJoin(users, eq(users.id, documents.updatedById))
    .where(workstreamId ? eq(documents.workstreamId, workstreamId) : undefined)
    .orderBy(desc(documents.updatedAt));
  return rows.map((r) => ({ ...r.d, wsTitle: r.wsTitle, editor: r.editor }));
}

export async function getDocument(slug: string) {
  const [d] = await db.select().from(documents).where(eq(documents.slug, slug)).limit(1);
  if (!d) return null;
  const revisions = await db
    .select({ r: documentRevisions, editor: publicName })
    .from(documentRevisions)
    .leftJoin(users, eq(users.id, documentRevisions.editorId))
    .where(eq(documentRevisions.documentId, d.id))
    .orderBy(desc(documentRevisions.createdAt));
  const ws = d.workstreamId ? (await db.select().from(workstreams).where(eq(workstreams.id, d.workstreamId)))[0] ?? null : null;
  const userIds = [d.authorId, d.updatedById].filter(Boolean) as string[];
  const people = userIds.length ? await db.select({ id: users.id, name: publicName }).from(users).where(inArray(users.id, userIds)) : [];
  const nameOf = (id: string | null) => people.find((p) => p.id === id)?.name ?? null;
  return {
    ...d,
    workstream: ws,
    authorName: nameOf(d.authorId),
    editorName: nameOf(d.updatedById),
    revisions: revisions.map((r) => ({ ...r.r, editor: r.editor })),
  };
}
