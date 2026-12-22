import "server-only";
import { creditedHandle, creditedName, publicName } from "@/lib/privacy";
import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { ideas, pollOptions, polls, pollVotes, proposalPositions, proposals, users } from "@/db/schema";
import type { ProposalStatus, Stance } from "@/db/schema/decide";

export type Proposal = typeof proposals.$inferSelect;
export const STANCES: Stance[] = ["support", "neutral", "concern", "object"];
export const ACTIVE_STATUSES: ProposalStatus[] = ["discussion", "voting"];

export async function listProposals(status?: ProposalStatus | null) {
  return db
    .select({ p: proposals, authorName: creditedName, authorHandle: creditedHandle })
    .from(proposals)
    .leftJoin(users, eq(users.id, proposals.authorId))
    .where(status ? eq(proposals.status, status) : undefined)
    .orderBy(desc(proposals.createdAt));
}

export async function getProposalByNumber(num: number) {
  const [row] = await db
    .select({ p: proposals, authorName: creditedName, authorHandle: creditedHandle })
    .from(proposals)
    .leftJoin(users, eq(users.id, proposals.authorId))
    .where(eq(proposals.number, num))
    .limit(1);
  return row ?? null;
}

export async function getPositions(proposalId: string) {
  return db
    .select({
      stance: proposalPositions.stance,
      reason: proposalPositions.reason,
      userId: proposalPositions.userId,
      updatedAt: proposalPositions.updatedAt,
      name: users.name,
      handle: users.handle,
      avatarSeed: users.avatarSeed,
    })
    .from(proposalPositions)
    .innerJoin(users, eq(users.id, proposalPositions.userId))
    .where(eq(proposalPositions.proposalId, proposalId))
    .orderBy(desc(proposalPositions.updatedAt));
}

export function tally(positions: { stance: Stance }[]) {
  const t: Record<Stance, number> = { support: 0, neutral: 0, concern: 0, object: 0 };
  for (const p of positions) t[p.stance]++;
  return t;
}

export function evaluate(method: string, t: Record<Stance, number>) {
  const total = t.support + t.neutral + t.concern + t.object;
  if (method === "majority") {
    const passes = t.support > t.object + t.concern;
    return {
      passes,
      label: total === 0 ? "No positions yet" : passes ? "Majority in favour" : "No majority in favour",
      detail: `${t.support} support vs ${t.concern + t.object} concern/object`,
    };
  }
  if (method === "poll") {
    return { passes: total > 0 && t.object === 0, label: "Decided by the attached poll", detail: `${total} positions taken` };
  }
  const passes = t.object === 0;
  return {
    passes,
    label: passes ? "Consent check passes" : "Consent blocked",
    detail: passes
      ? `No reasoned objections${t.concern ? ` · ${t.concern} concern(s) to address` : ""}`
      : `${t.object} reasoned objection(s) must be resolved`,
  };
}

export type PollResult = Awaited<ReturnType<typeof getPolls>>[number];

/** Polls with options, results and the viewer's votes. Borda count for ranked polls. */
export async function getPolls(opts: { proposalId?: string | null; standalone?: boolean; viewerId?: string | null; openOnly?: boolean }) {
  const conds = [];
  if (opts.proposalId) conds.push(eq(polls.proposalId, opts.proposalId));
  if (opts.standalone) conds.push(isNull(polls.proposalId));
  if (opts.openOnly) conds.push(eq(polls.status, "open"));
  const ps = await db
    .select()
    .from(polls)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(polls.createdAt));
  if (ps.length === 0) return [];
  const ids = ps.map((p) => p.id);
  const [opts2, votes] = await Promise.all([
    db.select().from(pollOptions).where(inArray(pollOptions.pollId, ids)).orderBy(asc(pollOptions.sortOrder)),
    db.select().from(pollVotes).where(inArray(pollVotes.pollId, ids)),
  ]);
  return ps.map((poll) => {
    const options = opts2.filter((o) => o.pollId === poll.id);
    const pv = votes.filter((v) => v.pollId === poll.id);
    const voters = new Set(pv.map((v) => v.userId));
    const n = options.length;
    const results = options.map((o) => {
      const ov = pv.filter((v) => v.optionId === o.id);
      const score = poll.kind === "ranked" ? ov.reduce((s, v) => s + (v.rank ? Math.max(0, n - v.rank) : 0), 0) : ov.length;
      return { id: o.id, label: o.label, votes: ov.length, score };
    });
    const maxScore = Math.max(1, ...results.map((r) => r.score));
    const mine = opts.viewerId ? pv.filter((v) => v.userId === opts.viewerId) : [];
    return {
      poll,
      options,
      results,
      maxScore,
      voterCount: voters.size,
      myVotes: Object.fromEntries(mine.map((v) => [v.optionId, v.rank ?? 1])) as Record<string, number>,
    };
  });
}

export async function listIdeas() {
  return db
    .select({ i: ideas, authorName: creditedName })
    .from(ideas)
    .leftJoin(users, eq(users.id, ideas.authorId))
    .orderBy(desc(ideas.createdAt));
}

export async function getIdea(id: string) {
  const [row] = await db.select().from(ideas).where(eq(ideas.id, id)).limit(1);
  return row ?? null;
}
