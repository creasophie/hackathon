"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { calendarEvents, milestones, tasks, type MilestoneStatus, type TaskPriority, type TaskStatus } from "@/db/schema";
import { getCurrentUser, isSteward } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import type { ActionState } from "@/lib/action";
import { optStr, str } from "@/lib/utils";

const STATUSES: TaskStatus[] = ["todo", "doing", "review", "done"];
const PRIORITIES: TaskPriority[] = ["low", "normal", "high", "critical"];
const MS: MilestoneStatus[] = ["upcoming", "at_risk", "done", "missed"];
const isDate = (s: string | null) => !s || /^\d{4}-\d{2}-\d{2}$/.test(s);

function revalidateOrganise(extra?: string | null) {
  revalidatePath("/organise", "layout");
  revalidatePath("/groups", "layout");
  if (extra) revalidatePath(extra);
}

export async function createTask(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to create tasks." };
  const title = str(fd.get("title"));
  if (title.length < 3) return { error: "Please check the form.", fieldErrors: { title: "Title needs at least 3 characters." } };
  const priority = (str(fd.get("priority")) || "normal") as TaskPriority;
  if (!PRIORITIES.includes(priority)) return { error: "Invalid priority." };
  const dueDate = optStr(fd.get("dueDate"));
  if (!isDate(dueDate)) return { error: "Invalid due date." };
  const [t] = await db
    .insert(tasks)
    .values({
      title,
      description: optStr(fd.get("description")),
      priority,
      dueDate,
      workstreamId: optStr(fd.get("workstreamId")),
      groupId: optStr(fd.get("groupId")),
      milestoneId: optStr(fd.get("milestoneId")),
      assigneeId: fd.get("assignSelf") ? user.id : null,
      createdById: user.id,
    })
    .returning();
  const path = optStr(fd.get("path"));
  await logActivity({ actorId: user.id, verb: "created", targetType: "task", targetId: t.id, summary: `created task “${title}”`, href: path ?? "/organise/tasks" });
  revalidateOrganise(path);
  return { ok: true, message: "Task created.", id: t.id };
}

async function loadTask(id: string) {
  const [t] = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1);
  return t ?? null;
}

export async function setTaskStatus(fd: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  const id = str(fd.get("id"));
  const status = str(fd.get("status")) as TaskStatus;
  if (!STATUSES.includes(status)) return;
  const t = await loadTask(id);
  if (!t) return;
  await db.update(tasks).set({ status, updatedAt: new Date() }).where(eq(tasks.id, id));
  await logActivity({ actorId: user.id, verb: "moved", targetType: "task", targetId: id, summary: `moved task “${t.title}” to ${status}`, href: optStr(fd.get("path")) ?? "/organise/tasks" });
  revalidateOrganise(optStr(fd.get("path")));
}

export async function claimTask(fd: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  const id = str(fd.get("id"));
  const t = await loadTask(id);
  if (!t || t.assigneeId) return;
  await db.update(tasks).set({ assigneeId: user.id, status: t.status === "todo" ? "doing" : t.status, updatedAt: new Date() }).where(eq(tasks.id, id));
  await logActivity({ actorId: user.id, verb: "claimed", targetType: "task", targetId: id, summary: `claimed task “${t.title}”`, href: optStr(fd.get("path")) ?? "/organise/tasks" });
  revalidateOrganise(optStr(fd.get("path")));
}

export async function unassignTask(fd: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  const id = str(fd.get("id"));
  const t = await loadTask(id);
  if (!t || (t.assigneeId !== user.id && !isSteward(user))) return;
  await db.update(tasks).set({ assigneeId: null, updatedAt: new Date() }).where(eq(tasks.id, id));
  await logActivity({ actorId: user.id, verb: "released", targetType: "task", targetId: id, summary: `released task “${t.title}”`, href: optStr(fd.get("path")) ?? "/organise/tasks" });
  revalidateOrganise(optStr(fd.get("path")));
}

export async function createMilestone(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to add milestones." };
  const title = str(fd.get("title"));
  const dueDate = str(fd.get("dueDate"));
  const fieldErrors: Record<string, string> = {};
  if (title.length < 3) fieldErrors.title = "Title needs at least 3 characters.";
  if (!dueDate || !isDate(dueDate)) fieldErrors.dueDate = "Pick a due date.";
  if (Object.keys(fieldErrors).length) return { error: "Please check the form.", fieldErrors };
  const [m] = await db
    .insert(milestones)
    .values({ title, dueDate, description: optStr(fd.get("description")), workstreamId: optStr(fd.get("workstreamId")) })
    .returning();
  await logActivity({ actorId: user.id, verb: "added", targetType: "milestone", targetId: m.id, summary: `added milestone “${title}”`, href: "/organise/milestones" });
  revalidateOrganise();
  return { ok: true, message: "Milestone added.", id: m.id };
}

export async function setMilestoneStatus(fd: FormData) {
  const user = await getCurrentUser();
  if (!user || !isSteward(user)) return;
  const id = str(fd.get("id"));
  const status = str(fd.get("status")) as MilestoneStatus;
  if (!MS.includes(status)) return;
  const [m] = await db.update(milestones).set({ status }).where(eq(milestones.id, id)).returning();
  if (!m) return;
  await logActivity({ actorId: user.id, verb: "updated", targetType: "milestone", targetId: id, summary: `marked milestone “${m.title}” as ${status.replace("_", " ")}`, href: "/organise/milestones" });
  revalidateOrganise();
}

export async function createEvent(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to add events." };
  const title = str(fd.get("title"));
  const startsAt = str(fd.get("startsAt"));
  const fieldErrors: Record<string, string> = {};
  if (title.length < 3) fieldErrors.title = "Title needs at least 3 characters.";
  if (!startsAt || Number.isNaN(Date.parse(startsAt))) fieldErrors.startsAt = "Pick a start date and time.";
  if (Object.keys(fieldErrors).length) return { error: "Please check the form.", fieldErrors };
  const link = optStr(fd.get("link"));
  if (link && !/^https?:\/\//.test(link)) return { error: "Link must start with http(s)://" };
  const [e] = await db
    .insert(calendarEvents)
    .values({
      title,
      startsAt,
      endsAt: optStr(fd.get("endsAt")),
      description: optStr(fd.get("description")),
      location: optStr(fd.get("location")),
      link,
      workstreamId: optStr(fd.get("workstreamId")),
      createdById: user.id,
    })
    .returning();
  await logActivity({ actorId: user.id, verb: "scheduled", targetType: "milestone", targetId: e.id, summary: `scheduled “${title}” on the organising calendar`, href: "/organise/calendar" });
  revalidateOrganise();
  return { ok: true, message: "Event added to the calendar.", id: e.id };
}
