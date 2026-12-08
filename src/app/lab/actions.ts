"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { conversations, directions, projects } from "@/db/schema";
import type { DirectionStatus, Insights } from "@/db/schema";
import type { ActionState } from "@/lib/action";
import { logActivity } from "@/lib/activity";
import { getLabAssistant, parsePastedReply, type LabReply } from "@/lib/ai";
import { buildLabContext, canEditConversation, getConversation } from "@/lib/lab";
import { getCurrentUser } from "@/lib/session";
import { METHOD_STAGES, type MethodStage } from "@/lib/taxonomy";
import { optStr, optUuid, parseList, str, uniqueSlug } from "@/lib/utils";

const MAX_TRANSCRIPT = 200_000;
const UUID = /^[0-9a-f-]{36}$/i;

async function editable(id: string) {
  const user = await getCurrentUser();
  if (!UUID.test(id)) return { user, row: null, ok: false } as const;
  const row = await getConversation(id);
  const ok = !!row && (await canEditConversation(row.c, user));
  return { user, row, ok } as const;
}

function stageOf(v: string): MethodStage {
  return (METHOD_STAGES as readonly string[]).includes(v) ? (v as MethodStage) : "experiment";
}

export async function createConversation(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to start a conversation." };
  const title = str(fd.get("title"));
  const transcript = str(fd.get("transcript"));
  const fieldErrors: Record<string, string> = {};
  if (title.length < 3) fieldErrors.title = "Give the conversation a title.";
  if (transcript.length > MAX_TRANSCRIPT) fieldErrors.transcript = "This transcript is very long; split it into parts.";
  if (Object.keys(fieldErrors).length) return { error: "Please fix the highlighted fields.", fieldErrors };
  const [row] = await db
    .insert(conversations)
    .values({
      title: title.slice(0, 160),
      groupId: optUuid(fd.get("groupId")),
      themeId: optUuid(fd.get("themeId")),
      stage: stageOf(str(fd.get("stage"))),
      objectives: optStr(fd.get("objectives"))?.slice(0, 2000) ?? null,
      transcript,
      transcriptSource: transcript ? (str(fd.get("transcriptSource")) === "file" ? "file" : "typed") : null,
      createdById: user.id,
    })
    .returning({ id: conversations.id });
  await logActivity({ actorId: user.id, verb: "started", targetType: "conversation", targetId: row.id, summary: `started the Lab conversation “${title}”`, href: `/lab/${row.id}` });
  revalidatePath("/lab");
  redirect(`/lab/${row.id}`);
}

export async function updateTranscript(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { row, ok } = await editable(str(fd.get("id")));
  if (!row || !ok) return { error: "Only the group (or an organiser) can edit this conversation." };
  const transcript = str(fd.get("transcript"));
  if (transcript.length > MAX_TRANSCRIPT) return { error: "This transcript is very long; split it into parts." };
  await db
    .update(conversations)
    .set({
      transcript,
      transcriptSource: str(fd.get("transcriptSource")) === "file" ? "file" : "typed",
      objectives: optStr(fd.get("objectives"))?.slice(0, 2000) ?? null,
    })
    .where(eq(conversations.id, row.c.id));
  revalidatePath(`/lab/${row.c.id}`);
  return { ok: true, message: "Transcript saved." };
}

/** Store a reply (from the configured AI, or pasted from any AI chat) as the summary plus new suggested directions. */
async function storeReply(conversationId: string, userId: string, reply: LabReply, source: string, model: string | null) {
  const insights: Insights = { insights: reply.insights, challenges: reply.challenges, opportunities: reply.opportunities, questions: reply.questions };
  await db.update(conversations).set({ summary: reply.summary, insights, summarySource: source }).where(eq(conversations.id, conversationId));
  if (reply.directions.length) {
    await db.insert(directions).values(
      reply.directions.slice(0, 8).map((d) => ({
        conversationId,
        title: d.title.slice(0, 200),
        summary: d.summary.slice(0, 2000),
        rationale: d.rationale.slice(0, 2000) || null,
        source: "ai" as const,
        model,
        createdById: userId,
      })),
    );
  }
}

export async function generateWithAI(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { user, row, ok } = await editable(str(fd.get("id")));
  if (!row || !ok || !user) return { error: "Only the group (or an organiser) can run the AI on this conversation." };
  if (row.c.transcript.trim().length < 200) return { error: "Add the transcript first (at least a few paragraphs)." };
  const assistant = getLabAssistant();
  if (!assistant) return { error: "No AI is connected to the platform. Use “Use your own AI” instead." };
  try {
    const reply = await assistant.analyse(await buildLabContext(row.c));
    await storeReply(row.c.id, user.id, reply, `ai:${assistant.model}`, assistant.model);
  } catch (e) {
    console.error("lab ai failed", e);
    return { error: e instanceof Error && e.message.startsWith("The AI") ? e.message : "The AI could not finish. Try again in a moment, or use your own AI." };
  }
  await logActivity({ actorId: user.id, verb: "analysed", targetType: "conversation", targetId: row.c.id, summary: `asked the AI for a summary and directions on “${row.c.title}”`, href: `/lab/${row.c.id}` });
  revalidatePath(`/lab/${row.c.id}`);
  return { ok: true, message: "Summary and directions are ready. Read them critically: correct, refine or reject what doesn't fit." };
}

export async function importReply(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { user, row, ok } = await editable(str(fd.get("id")));
  if (!row || !ok || !user) return { error: "Only the group (or an organiser) can edit this conversation." };
  const reply = parsePastedReply(str(fd.get("reply")));
  if (!reply) return { error: "That doesn't look like the JSON answer the prompt asks for. Paste the AI's full reply." };
  await storeReply(row.c.id, user.id, reply, "manual", optStr(fd.get("model"))?.slice(0, 80) ?? "own AI");
  await logActivity({ actorId: user.id, verb: "analysed", targetType: "conversation", targetId: row.c.id, summary: `added an AI summary and directions to “${row.c.title}”`, href: `/lab/${row.c.id}` });
  revalidatePath(`/lab/${row.c.id}`);
  return { ok: true, message: "Imported. Now read, correct and choose." };
}

/** Participants correct and refine the summary. Once edited by people it is no longer marked as AI output. */
export async function updateSummary(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { row, ok } = await editable(str(fd.get("id")));
  if (!row || !ok) return { error: "Only the group (or an organiser) can edit this conversation." };
  const insights: Insights = {
    insights: parseLines(fd.get("insights")),
    challenges: parseLines(fd.get("challenges")),
    opportunities: parseLines(fd.get("opportunities")),
    questions: parseLines(fd.get("questions")),
  };
  await db.update(conversations).set({ summary: optStr(fd.get("summary")), insights, summarySource: "manual" }).where(eq(conversations.id, row.c.id));
  revalidatePath(`/lab/${row.c.id}`);
  return { ok: true, message: "Saved." };
}

function parseLines(v: FormDataEntryValue | null) {
  return typeof v === "string" ? v.split("\n").map((s) => s.replace(/^[-•*]\s*/, "").trim()).filter(Boolean).slice(0, 30) : [];
}

export async function addDirection(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { user, row, ok } = await editable(str(fd.get("id")));
  if (!row || !ok || !user) return { error: "Only the group (or an organiser) can add directions." };
  const title = str(fd.get("title"));
  const summary = str(fd.get("summary"));
  if (title.length < 3 || summary.length < 10) return { error: "Give the direction a title and a sentence or two." };
  await db.insert(directions).values({ conversationId: row.c.id, title: title.slice(0, 200), summary: summary.slice(0, 2000), source: "human", createdById: user.id });
  revalidatePath(`/lab/${row.c.id}`);
  return { ok: true, message: "Direction added." };
}

export async function updateDirection(_p: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd.get("directionId"));
  const [d] = UUID.test(id) ? await db.select().from(directions).where(eq(directions.id, id)).limit(1) : [];
  if (!d) return { error: "Direction not found." };
  const { ok } = await editable(d.conversationId);
  if (!ok) return { error: "Only the group (or an organiser) can edit directions." };
  const title = str(fd.get("title"));
  const summary = str(fd.get("summary"));
  if (title.length < 3 || summary.length < 10) return { error: "Keep a title and a sentence or two." };
  await db.update(directions).set({ title: title.slice(0, 200), summary: summary.slice(0, 2000), rationale: optStr(fd.get("rationale"))?.slice(0, 2000) ?? null }).where(eq(directions.id, id));
  revalidatePath(`/lab/${d.conversationId}`);
  return { ok: true, message: "Saved." };
}

export async function setDirectionStatus(fd: FormData) {
  const id = str(fd.get("directionId"));
  const status = str(fd.get("status")) as DirectionStatus;
  if (!["suggested", "shortlisted", "selected", "rejected"].includes(status)) throw new Error("Unknown status");
  const [d] = UUID.test(id) ? await db.select().from(directions).where(eq(directions.id, id)).limit(1) : [];
  if (!d) throw new Error("Not found");
  const { user, row, ok } = await editable(d.conversationId);
  if (!ok || !user || !row) throw new Error("Only the group (or an organiser) can choose directions.");
  await db.update(directions).set({ status }).where(eq(directions.id, id));
  if (status === "selected") {
    await logActivity({ actorId: user.id, verb: "selected", targetType: "direction", targetId: id, summary: `selected the direction “${d.title}” in “${row.c.title}”`, href: `/lab/${row.c.id}` });
  }
  revalidatePath(`/lab/${d.conversationId}`);
}

/** Step 8–9: a selected direction becomes a concrete project description in Results, linked to theme and conversation. */
export async function developDirection(fd: FormData) {
  const id = str(fd.get("directionId"));
  const [d] = UUID.test(id) ? await db.select().from(directions).where(eq(directions.id, id)).limit(1) : [];
  if (!d) throw new Error("Not found");
  const { user, row, ok } = await editable(d.conversationId);
  if (!ok || !user || !row) throw new Error("Only the group (or an organiser) can develop directions.");
  if (d.projectId) {
    const [p] = await db.select({ slug: projects.slug }).from(projects).where(eq(projects.id, d.projectId)).limit(1);
    if (p) redirect(`/results/${p.slug}`);
  }
  const slug = uniqueSlug(d.title);
  const description = [d.summary, d.rationale ? `Why: ${d.rationale}` : null, `Grew from the Lab conversation “${row.c.title}”.`].filter(Boolean).join("\n\n");
  const [p] = await db
    .insert(projects)
    .values({
      slug,
      title: d.title,
      tagline: d.summary.split(/(?<=[.!?])\s/)[0].slice(0, 200),
      description,
      kind: "idea",
      stage: "idea",
      themeId: row.c.themeId,
      groupId: row.c.groupId,
      conversationId: row.c.id,
      tags: parseList(row.theme?.title ?? ""),
      createdById: user.id,
    })
    .returning({ id: projects.id });
  await db.update(directions).set({ projectId: p.id, status: "selected" }).where(and(eq(directions.id, d.id)));
  await logActivity({ actorId: user.id, verb: "developed", targetType: "project", targetId: p.id, summary: `turned the direction “${d.title}” into a result`, href: `/results/${slug}` });
  revalidatePath(`/lab/${row.c.id}`);
  revalidatePath("/results");
  redirect(`/results/${slug}`);
}
