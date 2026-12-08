"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { projectUpdates, projects } from "@/db/schema";
import type { ProjectKind, ProjectStage } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import type { ActionState } from "@/lib/action";
import { optStr, optUuid, parseList, str, uniqueSlug } from "@/lib/utils";
import { PROJECT_KINDS, PROJECT_STAGES, canEditProject } from "@/lib/results";

function url(v: FormDataEntryValue | null) {
  const s = optStr(v);
  if (s && !/^https?:\/\//i.test(s)) return { error: true as const };
  return { value: s };
}

export async function createProject(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to add a result." };
  const title = str(fd.get("title"));
  const tagline = str(fd.get("tagline"));
  const description = str(fd.get("description"));
  const stage = (str(fd.get("stage")) || "idea") as ProjectStage;
  if (title.length < 2) return { error: "Give the project a name." };
  if (tagline.length < 3) return { error: "Add a one-line tagline." };
  if (description.length < 10) return { error: "Describe the project in a few sentences." };
  if (!PROJECT_STAGES.includes(stage)) return { error: "Pick a stage." };
  const kind = (str(fd.get("kind")) || "project") as ProjectKind;
  if (!PROJECT_KINDS.includes(kind)) return { error: "Pick what kind of result this is." };
  const repo = url(fd.get("repoUrl"));
  const demo = url(fd.get("demoUrl"));
  if ("error" in repo || "error" in demo) return { error: "Links should start with http:// or https://" };
  const slug = uniqueSlug(title);
  const [row] = await db
    .insert(projects)
    .values({
      slug,
      title,
      tagline,
      description,
      stage,
      kind,
      themeId: optUuid(fd.get("themeId")),
      challengeId: optStr(fd.get("challengeId")),
      repoUrl: repo.value,
      demoUrl: demo.value,
      lookingFor: optStr(fd.get("lookingFor")),
      tags: parseList(fd.get("tags")),
      createdById: user.id,
    })
    .returning({ id: projects.id });
  await logActivity({ actorId: user.id, verb: "created", targetType: "project", targetId: row.id, summary: `added the project “${title}”`, href: `/results/${slug}` });
  revalidatePath("/results");
  redirect(`/results/${slug}`);
}

export async function postProjectUpdate(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in first." };
  const projectId = str(fd.get("projectId"));
  const [p] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
  if (!p) return { error: "Project not found." };
  if (!(await canEditProject(p, user))) return { error: "Only the team behind this project can post updates." };
  const title = str(fd.get("title"));
  const body = str(fd.get("body"));
  if (title.length < 2 || body.length < 5) return { error: "Add a title and a few words." };
  const stage = str(fd.get("stage")) as ProjectStage;
  await db.insert(projectUpdates).values({ projectId, title, body, authorId: user.id });
  await db
    .update(projects)
    .set({ updatedAt: new Date(), ...(PROJECT_STAGES.includes(stage) ? { stage } : {}) })
    .where(eq(projects.id, projectId));
  await logActivity({ actorId: user.id, verb: "posted an update on", targetType: "project", targetId: projectId, summary: `posted “${title}” on ${p.title}`, href: `/results/${p.slug}` });
  revalidatePath(`/results/${p.slug}`);
  revalidatePath("/results");
  return { ok: true, message: "Update posted." };
}
