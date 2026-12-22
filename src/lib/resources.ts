import "server-only";
import { creditedHandle, creditedName, publicName } from "@/lib/privacy";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { bounties, budgetLines, challenges, contributions, partners, requirements, users, venues } from "@/db/schema";

export const VENUE_STATUSES = ["candidate", "contacted", "visiting", "negotiating", "confirmed", "rejected"] as const;
export const REQUIREMENT_CATEGORIES = ["venue", "production", "av_tech", "catering", "accessibility", "safety", "travel", "communication"] as const;
export const REQUIREMENT_STATUSES = ["open", "in_progress", "arranged", "not_needed"] as const;
export const PARTNER_KINDS = ["sponsor", "foundation", "knowledge", "community", "media", "venue", "government", "technology"] as const;
export const PARTNER_STATUSES = ["prospect", "contacted", "in_talks", "committed", "declined"] as const;
export const BUDGET_KINDS = ["expense", "income"] as const;
export const BUDGET_STATUSES = ["estimate", "committed", "paid", "received"] as const;
export const CONTRIBUTION_KINDS = ["money", "in_kind", "time", "expertise", "network", "space"] as const;
export const CONTRIBUTION_STATUSES = ["offered", "accepted", "delivered", "declined"] as const;
export const BOUNTY_STATUSES = ["proposed", "funded", "open", "awarded", "withdrawn"] as const;

export const resourceTabs = [
  { href: "/funding", label: "Approach" },
  { href: "/funding/partners", label: "Partners" },
  { href: "/funding/budget", label: "Budget" },
  { href: "/funding/contribute", label: "Contribute" },
  { href: "/funding/bounties", label: "Prize ideas" },
];

export async function getVenues() {
  return db.select().from(venues).orderBy(desc(venues.isPreferred), asc(venues.createdAt));
}

export async function getRequirements() {
  return db
    .select({ r: requirements, ownerName: publicName, ownerHandle: users.handle })
    .from(requirements)
    .leftJoin(users, eq(users.id, requirements.ownerId))
    .orderBy(asc(requirements.category), asc(requirements.createdAt));
}

export async function getPartners() {
  return db.select().from(partners).orderBy(asc(partners.createdAt));
}

export async function getBudgetLines() {
  return db.select().from(budgetLines).orderBy(asc(budgetLines.kind), asc(budgetLines.category), asc(budgetLines.createdAt));
}

export async function getContributions() {
  return db
    .select({ c: contributions, userName: publicName, userHandle: users.handle })
    .from(contributions)
    .leftJoin(users, eq(users.id, contributions.userId))
    .orderBy(desc(contributions.createdAt));
}

export async function getBounties() {
  return db
    .select({ b: bounties, challengeTitle: challenges.title, challengeSlug: challenges.slug })
    .from(bounties)
    .leftJoin(challenges, eq(challenges.id, bounties.challengeId))
    .orderBy(desc(bounties.createdAt));
}

export async function getChallengeOptions() {
  try {
    return await db.select({ id: challenges.id, title: challenges.title }).from(challenges).orderBy(asc(challenges.title));
  } catch {
    return [];
  }
}

export type BudgetLine = typeof budgetLines.$inferSelect;

export function budgetSummary(lines: BudgetLine[]) {
  const expenses = lines.filter((l) => l.kind === "expense");
  const income = lines.filter((l) => l.kind === "income");
  const planned = expenses.reduce((s, l) => s + l.amount, 0);
  const committedExpenses = expenses.filter((l) => l.status !== "estimate").reduce((s, l) => s + l.amount, 0);
  const committedIncome = income.filter((l) => l.status === "committed" || l.status === "received").reduce((s, l) => s + l.amount, 0);
  const expectedIncome = income.reduce((s, l) => s + l.amount, 0);
  const gap = Math.max(0, planned - committedIncome);
  return { planned, committedExpenses, committedIncome, expectedIncome, gap, coverage: planned > 0 ? committedIncome / planned : 0 };
}
