"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { ideas, keyDecisions, pollOptions, polls, pollVotes, proposalPositions, proposals } from "@/db/schema";
import {
  PROPOSAL_CATEGORIES,
  type DecisionMethod,
  type IdeaStatus,
  type KeyDecisionStatus,
  type PollKind,
  type ProposalCategory,
  type ProposalStatus,
  type Stance,
} from "@/db/schema/decide";
import type { ActionState } from "@/lib/action";
import { logActivity } from "@/lib/activity";
import { getCurrentUser, isSteward } from "@/lib/session";
import { optStr, str } from "@/lib/utils";

function revalidateDecide() {
  revalidatePath("/decide", "layout");
}

function lines(v: FormDataEntryValue | null) {
  return [...new Set(str(v).split("\n").map((s) => s.trim()).filter(Boolean))].slice(0, 20);
}

async function createPoll(q: { question: string; description: string | null; kind: PollKind; options: string[]; proposalId: string | null; userId: string }) {
  const [poll] = await db
    .insert(polls)
    .values({ question: q.question, description: q.description, kind: q.kind, proposalId: q.proposalId, createdById: q.userId })
    .returning();
  await db.insert(pollOptions).values(q.options.map((label, i) => ({ pollId: poll.id, label, sortOrder: i })));
  return poll;
}

export async function createProposal(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to make a proposal." };
  const title = str(fd.get("title"));
  const summary = str(fd.get("summary"));
  const body = str(fd.get("body"));
  const category = str(fd.get("category")) as ProposalCategory;
  const decisionMethod = str(fd.get("decisionMethod")) as DecisionMethod;
  const resolvesKey = optStr(fd.get("resolvesKey"));
  const resolvesValue = optStr(fd.get("resolvesValue"));
  const pollOpts = lines(fd.get("pollOptions"));
  const fromIdea = optStr(fd.get("fromIdea"));
  const fieldErrors: Record<string, string> = {};
  if (title.length < 6) fieldErrors.title = "Give a clear title (at least 6 characters).";
  if (summary.length < 10) fieldErrors.summary = "Summarise the proposal in a sentence.";
  if (body.length < 20) fieldErrors.body = "Explain the proposal (at least 20 characters).";
  if (!PROPOSAL_CATEGORIES.includes(category)) fieldErrors.category = "Pick a category.";
  if (!["consent", "majority", "poll"].includes(decisionMethod)) fieldErrors.decisionMethod = "Pick a method.";
  if (resolvesKey && !resolvesValue) fieldErrors.resolvesValue = "What value should this decision get if accepted?";
  if (decisionMethod === "poll" && pollOpts.length < 2) fieldErrors.pollOptions = "A poll needs at least two options.";
  if (pollOpts.length === 1) fieldErrors.pollOptions = "Add at least two options, or none.";
  if (Object.keys(fieldErrors).length) return { error: "Please fix the highlighted fields.", fieldErrors };

  const [p] = await db
    .insert(proposals)
    .values({ title, summary, body, category, decisionMethod, resolvesKey, resolvesValue, authorId: user.id, status: "discussion" })
    .returning();
  if (pollOpts.length >= 2) {
    await createPoll({ question: `Which option for: ${title}?`, description: null, kind: "single", options: pollOpts, proposalId: p.id, userId: user.id });
  }
  if (resolvesKey) {
    await db
      .update(keyDecisions)
      .set({ status: "proposed", proposalId: p.id })
      .where(and(eq(keyDecisions.key, resolvesKey), eq(keyDecisions.status, "open")));
  }
  if (fromIdea) {
    await db.update(ideas).set({ proposalId: p.id, status: "adopted" }).where(eq(ideas.id, fromIdea));
  }
  await logActivity({ actorId: user.id, verb: "proposed", targetType: "proposal", targetId: p.id, summary: `proposed “${title}”`, href: `/decide/proposals/${p.number}` });
  revalidateDecide();
  redirect(`/decide/proposals/${p.number}`);
}

export async function takePosition(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to take a position." };
  const proposalId = str(fd.get("proposalId"));
  const stance = str(fd.get("stance")) as Stance;
  const reason = optStr(fd.get("reason"));
  if (!["support", "neutral", "concern", "object"].includes(stance)) return { error: "Choose a position." };
  if ((stance === "concern" || stance === "object") && !reason)
    return { error: "Please give a reason for a concern or objection.", fieldErrors: { reason: "Required for concern/object." } };
  const [p] = await db.select().from(proposals).where(eq(proposals.id, proposalId)).limit(1);
  if (!p) return { error: "Proposal not found." };
  if (!["discussion", "voting"].includes(p.status)) return { error: "This proposal is closed." };
  await db
    .insert(proposalPositions)
    .values({ proposalId, userId: user.id, stance, reason })
    .onConflictDoUpdate({ target: [proposalPositions.proposalId, proposalPositions.userId], set: { stance, reason, updatedAt: new Date() } });
  await logActivity({ actorId: user.id, verb: "took a position on", targetType: "proposal", targetId: p.id, summary: `${stance === "object" ? "objected to" : stance === "concern" ? "raised a concern on" : stance === "support" ? "supported" : "is neutral on"} “${p.title}”`, href: `/decide/proposals/${p.number}` });
  revalidateDecide();
  return { ok: true, message: "Your position is recorded." };
}

export async function moveProposal(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in first." };
  const proposalId = str(fd.get("proposalId"));
  const status = str(fd.get("status")) as ProposalStatus;
  const outcome = optStr(fd.get("outcome"));
  const [p] = await db.select().from(proposals).where(eq(proposals.id, proposalId)).limit(1);
  if (!p) return { error: "Proposal not found." };
  if (status === "withdrawn") {
    if (p.authorId !== user.id && !isSteward(user)) return { error: "Only the author can withdraw." };
  } else if (!isSteward(user)) return { error: "Only organisers can move proposals." };
  if (!["discussion", "voting", "accepted", "rejected", "withdrawn"].includes(status)) return { error: "Invalid status." };
  const final = status === "accepted" || status === "rejected";
  if (final && !outcome) return { error: "Describe the outcome when deciding.", fieldErrors: { outcome: "Required." } };
  const now = new Date();
  await db
    .update(proposals)
    .set({ status, outcome: outcome ?? p.outcome, decidedAt: final ? now : p.decidedAt, updatedAt: now })
    .where(eq(proposals.id, p.id));
  const href = `/decide/proposals/${p.number}`;
  if (status === "accepted" && p.resolvesKey && p.resolvesValue) {
    await db
      .update(keyDecisions)
      .set({ value: p.resolvesValue, status: "decided", proposalId: p.id, decidedAt: now })
      .where(eq(keyDecisions.key, p.resolvesKey));
    await logActivity({ actorId: user.id, verb: "decided", targetType: "key_decision", targetId: p.resolvesKey, summary: `decided ${p.resolvesKey}: “${p.resolvesValue}” via proposal #${p.number}`, href });
  }
  await logActivity({ actorId: user.id, verb: status === "withdrawn" ? "withdrew" : final ? status : "moved", targetType: "proposal", targetId: p.id, summary: `${status === "withdrawn" ? "withdrew" : final ? status : `moved to ${status}`} “${p.title}”`, href });
  if (final) await db.update(polls).set({ status: "closed" }).where(eq(polls.proposalId, p.id));
  revalidateDecide();
  return { ok: true, message: `Proposal is now ${status}.` };
}

export async function votePoll(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to vote." };
  const pollId = str(fd.get("pollId"));
  const [poll] = await db.select().from(polls).where(eq(polls.id, pollId)).limit(1);
  if (!poll) return { error: "Poll not found." };
  if (poll.status !== "open") return { error: "This poll is closed." };
  const options = await db.select().from(pollOptions).where(eq(pollOptions.pollId, pollId));
  const valid = new Set(options.map((o) => o.id));
  let rows: { optionId: string; rank: number | null }[] = [];
  if (poll.kind === "single") {
    const o = str(fd.get("option"));
    if (valid.has(o)) rows = [{ optionId: o, rank: null }];
  } else if (poll.kind === "multiple") {
    rows = fd.getAll("option").map(String).filter((o) => valid.has(o)).map((optionId) => ({ optionId, rank: null }));
  } else {
    const used = new Set<number>();
    for (const o of options) {
      const r = Number(str(fd.get(`rank_${o.id}`)));
      if (r >= 1 && r <= options.length) {
        if (used.has(r)) return { error: "Each rank can only be used once." };
        used.add(r);
        rows.push({ optionId: o.id, rank: r });
      }
    }
  }
  if (rows.length === 0) return { error: "Choose at least one option." };
  await db.delete(pollVotes).where(and(eq(pollVotes.pollId, pollId), eq(pollVotes.userId, user.id)));
  await db.insert(pollVotes).values(rows.map((r) => ({ ...r, pollId, userId: user.id })));
  await logActivity({ actorId: user.id, verb: "voted on", targetType: "poll", targetId: pollId, summary: `voted on “${poll.question}”`, href: "/decide/polls" });
  revalidateDecide();
  return { ok: true, message: "Vote saved — you can change it while the poll is open." };
}

export async function createStandalonePoll(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to create a poll." };
  const question = str(fd.get("question"));
  const description = optStr(fd.get("description"));
  const kind = str(fd.get("kind")) as PollKind;
  const options = lines(fd.get("options"));
  const fieldErrors: Record<string, string> = {};
  if (question.length < 6) fieldErrors.question = "Ask a clear question.";
  if (!["single", "multiple", "ranked"].includes(kind)) fieldErrors.kind = "Pick a type.";
  if (options.length < 2) fieldErrors.options = "At least two options, one per line.";
  if (Object.keys(fieldErrors).length) return { error: "Please fix the highlighted fields.", fieldErrors };
  const poll = await createPoll({ question, description, kind, options, proposalId: null, userId: user.id });
  await logActivity({ actorId: user.id, verb: "created", targetType: "poll", targetId: poll.id, summary: `opened the poll “${question}”`, href: "/decide/polls" });
  revalidateDecide();
  return { ok: true, message: "Poll created.", id: poll.id };
}

export async function closePoll(fd: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  const [poll] = await db.select().from(polls).where(eq(polls.id, str(fd.get("pollId")))).limit(1);
  if (!poll || (!isSteward(user) && poll.createdById !== user.id)) return;
  const status = poll.status === "open" ? "closed" : "open";
  await db.update(polls).set({ status }).where(eq(polls.id, poll.id));
  await logActivity({ actorId: user.id, verb: status === "closed" ? "closed" : "reopened", targetType: "poll", targetId: poll.id, summary: `${status === "closed" ? "closed" : "reopened"} the poll “${poll.question}”`, href: "/decide/polls" });
  revalidateDecide();
}

export async function submitIdea(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to share an idea." };
  const title = str(fd.get("title"));
  const body = optStr(fd.get("body"));
  const tag = str(fd.get("tag")).toLowerCase().replace(/[^a-z0-9-]+/g, "-").slice(0, 30) || "general";
  if (title.length < 4) return { error: "Give your idea a title.", fieldErrors: { title: "At least 4 characters." } };
  const [idea] = await db.insert(ideas).values({ title, body, tag, authorId: user.id }).returning();
  await logActivity({ actorId: user.id, verb: "shared", targetType: "idea", targetId: idea.id, summary: `shared the idea “${title}”`, href: "/decide/ideas" });
  revalidateDecide();
  return { ok: true, message: "Idea added to the inbox." };
}

export async function setIdeaStatus(fd: FormData) {
  const user = await getCurrentUser();
  if (!user || !isSteward(user)) return;
  const status = str(fd.get("status")) as IdeaStatus;
  if (!["new", "shortlisted", "adopted", "parked"].includes(status)) return;
  const [idea] = await db.update(ideas).set({ status }).where(eq(ideas.id, str(fd.get("ideaId")))).returning();
  if (!idea) return;
  await logActivity({ actorId: user.id, verb: status, targetType: "idea", targetId: idea.id, summary: `marked the idea “${idea.title}” as ${status}`, href: "/decide/ideas" });
  revalidateDecide();
}

export async function updateKeyDecision(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user || !isSteward(user)) return { error: "Only organisers can update key decisions." };
  const key = str(fd.get("key"));
  const value = str(fd.get("value"));
  const status = str(fd.get("status")) as KeyDecisionStatus;
  if (!value) return { error: "Value is required." };
  if (!["open", "proposed", "decided"].includes(status)) return { error: "Invalid status." };
  const [kd] = await db
    .update(keyDecisions)
    .set({ value, status, decidedAt: status === "decided" ? new Date() : null })
    .where(eq(keyDecisions.key, key))
    .returning();
  if (!kd) return { error: "Unknown key decision." };
  await logActivity({ actorId: user.id, verb: "updated", targetType: "key_decision", targetId: key, summary: `set ${kd.label} to “${value}” (${status})`, href: "/decide" });
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved." };
}
