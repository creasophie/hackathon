"use server";

import { revalidatePath } from "next/cache";
import { eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { bounties, budgetLines, contributions, partners, requirements, venues } from "@/db/schema";
import type { ActionState } from "@/lib/action";
import { logActivity } from "@/lib/activity";
import { getCurrentUser, isSteward } from "@/lib/session";
import { optInt, optStr, str } from "@/lib/utils";
import {
  BOUNTY_STATUSES,
  BUDGET_KINDS,
  BUDGET_STATUSES,
  CONTRIBUTION_KINDS,
  CONTRIBUTION_STATUSES,
  PARTNER_KINDS,
  PARTNER_STATUSES,
  REQUIREMENT_CATEGORIES,
  REQUIREMENT_STATUSES,
  VENUE_STATUSES,
} from "@/lib/resources";

function oneOf<T extends readonly string[]>(list: T, v: string): T[number] | null {
  return (list as readonly string[]).includes(v) ? (v as T[number]) : null;
}

function refresh(...paths: string[]) {
  revalidatePath("/funding");
  for (const p of paths) revalidatePath(p);
}

async function member() {
  return getCurrentUser();
}

async function steward() {
  const u = await getCurrentUser();
  return u && isSteward(u) ? u : null;
}

/* ---------------- Venues ---------------- */

export async function addVenue(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await member();
  if (!u) return { error: "Sign in to suggest a venue." };
  const name = str(fd.get("name"));
  const city = str(fd.get("city"));
  if (name.length < 2) return { error: "Give the venue a name.", fieldErrors: { name: "Required" } };
  if (city.length < 2) return { error: "Which city?", fieldErrors: { city: "Required" } };
  const [row] = await db
    .insert(venues)
    .values({
      name,
      city,
      address: optStr(fd.get("address")),
      description: optStr(fd.get("description")),
      capacity: optInt(fd.get("capacity")),
      costEstimate: optInt(fd.get("costEstimate")),
      pros: optStr(fd.get("pros")),
      cons: optStr(fd.get("cons")),
      website: optStr(fd.get("website")),
      ownerId: u.id,
    })
    .returning({ id: venues.id });
  await logActivity({ actorId: u.id, verb: "suggested", targetType: "venue", targetId: row.id, summary: `suggested venue “${name}”`, href: "/venue" });
  refresh("/venue");
  return { ok: true, message: "Venue added as a candidate.", id: row.id };
}

/** Organisers keep the venue details current (address, capacity, practical notes…) and mark the preferred one. */
export async function updateVenue(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await steward();
  if (!u) return { error: "Only organisers can edit venue details." };
  const id = str(fd.get("id"));
  const name = str(fd.get("name"));
  const city = str(fd.get("city"));
  if (name.length < 2 || city.length < 2) return { error: "A venue needs a name and a city." };
  const website = optStr(fd.get("website"));
  if (website && !/^https?:\/\//i.test(website)) return { error: "The website should start with http:// or https://" };
  const isPreferred = fd.get("isPreferred") === "on";
  if (isPreferred) await db.update(venues).set({ isPreferred: false }).where(ne(venues.id, id));
  const [row] = await db
    .update(venues)
    .set({
      name,
      city,
      address: optStr(fd.get("address")),
      description: optStr(fd.get("description")),
      capacity: optInt(fd.get("capacity")),
      costEstimate: optInt(fd.get("costEstimate")),
      pros: optStr(fd.get("pros")),
      cons: optStr(fd.get("cons")),
      website,
      isPreferred,
      updatedAt: new Date(),
    })
    .where(eq(venues.id, id))
    .returning({ name: venues.name });
  if (!row) return { error: "Venue not found." };
  await logActivity({ actorId: u.id, verb: "updated", targetType: "venue", targetId: id, summary: `updated the details of “${row.name}”`, href: "/venue" });
  refresh("/venue");
  return { ok: true, message: "Venue details saved." };
}

export async function setVenueStatus(fd: FormData) {
  const u = await steward();
  if (!u) throw new Error("Only organisers can change venue status.");
  const id = str(fd.get("id"));
  const status = oneOf(VENUE_STATUSES, str(fd.get("status")));
  if (!id || !status) return;
  const [row] = await db.update(venues).set({ status, updatedAt: new Date() }).where(eq(venues.id, id)).returning({ name: venues.name });
  if (row) await logActivity({ actorId: u.id, verb: "updated", targetType: "venue", targetId: id, summary: `moved venue “${row.name}” to ${status}`, href: "/venue" });
  refresh("/venue");
}

/* ---------------- Requirements ---------------- */

export async function addRequirement(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await member();
  if (!u) return { error: "Sign in to add a requirement." };
  const title = str(fd.get("title"));
  const category = oneOf(REQUIREMENT_CATEGORIES, str(fd.get("category")));
  if (title.length < 3) return { error: "Describe the requirement.", fieldErrors: { title: "Required" } };
  if (!category) return { error: "Pick a category." };
  const [row] = await db.insert(requirements).values({ title, category, notes: optStr(fd.get("notes")) }).returning({ id: requirements.id });
  await logActivity({ actorId: u.id, verb: "added", targetType: "requirement", targetId: row.id, summary: `added production requirement “${title}”`, href: "/venue#requirements" });
  refresh("/venue");
  return { ok: true, message: "Requirement added." };
}

export async function setRequirementStatus(fd: FormData) {
  const u = await member();
  if (!u) throw new Error("Sign in first.");
  const id = str(fd.get("id"));
  const status = oneOf(REQUIREMENT_STATUSES, str(fd.get("status")));
  if (!id || !status) return;
  const [row] = await db.select().from(requirements).where(eq(requirements.id, id)).limit(1);
  if (!row) return;
  if (row.ownerId !== u.id && !isSteward(u)) throw new Error("Only the owner or a steward can change this.");
  await db.update(requirements).set({ status, updatedAt: new Date() }).where(eq(requirements.id, id));
  await logActivity({ actorId: u.id, verb: "updated", targetType: "requirement", targetId: id, summary: `marked “${row.title}” as ${status.replace(/_/g, " ")}`, href: "/venue#requirements" });
  refresh("/venue");
}

export async function claimRequirement(fd: FormData) {
  const u = await member();
  if (!u) throw new Error("Sign in first.");
  const id = str(fd.get("id"));
  const release = str(fd.get("release")) === "1";
  const [row] = await db.select().from(requirements).where(eq(requirements.id, id)).limit(1);
  if (!row) return;
  if (release) {
    if (row.ownerId !== u.id && !isSteward(u)) return;
    await db.update(requirements).set({ ownerId: null, updatedAt: new Date() }).where(eq(requirements.id, id));
  } else {
    if (row.ownerId) return;
    await db.update(requirements).set({ ownerId: u.id, status: row.status === "open" ? "in_progress" : row.status, updatedAt: new Date() }).where(eq(requirements.id, id));
    await logActivity({ actorId: u.id, verb: "claimed", targetType: "requirement", targetId: id, summary: `took ownership of “${row.title}”`, href: "/venue#requirements" });
  }
  refresh("/venue");
}

/* ---------------- Partners ---------------- */

export async function addPartner(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await member();
  if (!u) return { error: "Sign in to introduce a partner." };
  const name = str(fd.get("name"));
  const kind = oneOf(PARTNER_KINDS, str(fd.get("kind")));
  if (name.length < 2) return { error: "Name the organisation.", fieldErrors: { name: "Required" } };
  if (!kind) return { error: "Pick a kind." };
  const [row] = await db
    .insert(partners)
    .values({ name, kind, website: optStr(fd.get("website")), description: optStr(fd.get("description")), contribution: optStr(fd.get("contribution")), ownerId: u.id })
    .returning({ id: partners.id });
  await logActivity({ actorId: u.id, verb: "introduced", targetType: "partner", targetId: row.id, summary: `added prospect partner “${name}”`, href: "/funding/partners" });
  refresh("/funding/partners");
  return { ok: true, message: "Added to the pipeline as a prospect." };
}

export async function setPartnerStatus(fd: FormData) {
  const u = await steward();
  if (!u) throw new Error("Only organisers can move partners.");
  const id = str(fd.get("id"));
  const status = oneOf(PARTNER_STATUSES, str(fd.get("status")));
  if (!id || !status) return;
  const [row] = await db.update(partners).set({ status, updatedAt: new Date() }).where(eq(partners.id, id)).returning({ name: partners.name });
  if (row) await logActivity({ actorId: u.id, verb: "updated", targetType: "partner", targetId: id, summary: `moved partner “${row.name}” to ${status.replace(/_/g, " ")}`, href: "/funding/partners" });
  refresh("/funding/partners");
}

/* ---------------- Budget ---------------- */

export async function saveBudgetLine(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await steward();
  if (!u) return { error: "Only organisers can edit the budget." };
  const id = optStr(fd.get("id"));
  const kind = oneOf(BUDGET_KINDS, str(fd.get("kind")));
  const status = oneOf(BUDGET_STATUSES, str(fd.get("status"))) ?? "estimate";
  const category = str(fd.get("category"));
  const title = str(fd.get("title"));
  const amount = optInt(fd.get("amount"));
  if (!kind) return { error: "Pick expense or income." };
  if (!category || !title) return { error: "Category and title are required." };
  if (amount == null || amount < 0) return { error: "Amount must be a positive whole number of euros.", fieldErrors: { amount: "Invalid" } };
  const values = { kind, status, category, title, amount, notes: optStr(fd.get("notes")), updatedAt: new Date() };
  if (id) {
    await db.update(budgetLines).set(values).where(eq(budgetLines.id, id));
    await logActivity({ actorId: u.id, verb: "updated", targetType: "budget", targetId: id, summary: `updated budget line “${title}”`, href: "/funding/budget" });
  } else {
    const [row] = await db.insert(budgetLines).values({ ...values, createdById: u.id }).returning({ id: budgetLines.id });
    await logActivity({ actorId: u.id, verb: "added", targetType: "budget", targetId: row.id, summary: `added ${kind} line “${title}”`, href: "/funding/budget" });
  }
  refresh("/funding/budget");
  return { ok: true, message: id ? "Line updated." : "Line added." };
}

export async function deleteBudgetLine(fd: FormData) {
  const u = await steward();
  if (!u) throw new Error("Only organisers can edit the budget.");
  const id = str(fd.get("id"));
  const [row] = await db.delete(budgetLines).where(eq(budgetLines.id, id)).returning({ title: budgetLines.title });
  if (row) await logActivity({ actorId: u.id, verb: "removed", targetType: "budget", targetId: id, summary: `removed budget line “${row.title}”`, href: "/funding/budget" });
  refresh("/funding/budget");
}

/* ---------------- Contributions ---------------- */

export async function offerContribution(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await member();
  if (!u) return { error: "Sign in to offer a contribution." };
  const kind = oneOf(CONTRIBUTION_KINDS, str(fd.get("kind")));
  const title = str(fd.get("title"));
  if (!kind) return { error: "Pick what kind of contribution." };
  if (title.length < 3) return { error: "Give your offer a short title.", fieldErrors: { title: "Required" } };
  const [row] = await db
    .insert(contributions)
    .values({ kind, title, description: optStr(fd.get("description")), valueEstimate: optInt(fd.get("valueEstimate")), contributorName: optStr(fd.get("contributorName")), userId: u.id })
    .returning({ id: contributions.id });
  await logActivity({ actorId: u.id, verb: "offered", targetType: "contribution", targetId: row.id, summary: `offered ${kind.replace(/_/g, " ")}: “${title}”`, href: "/funding/contribute" });
  refresh("/funding/contribute");
  return { ok: true, message: "Thank you. An organiser will follow up with you personally." };
}

export async function setContributionStatus(fd: FormData) {
  const u = await steward();
  if (!u) throw new Error("Only organisers can do this.");
  const id = str(fd.get("id"));
  const status = oneOf(CONTRIBUTION_STATUSES, str(fd.get("status")));
  if (!id || !status) return;
  const [row] = await db.update(contributions).set({ status, updatedAt: new Date() }).where(eq(contributions.id, id)).returning({ title: contributions.title });
  if (row) await logActivity({ actorId: u.id, verb: "updated", targetType: "contribution", targetId: id, summary: `marked contribution “${row.title}” as ${status}`, href: "/funding/contribute" });
  refresh("/funding/contribute");
}

/* ---------------- Bounties ---------------- */

export async function proposeBounty(_: ActionState, fd: FormData): Promise<ActionState> {
  const u = await member();
  if (!u) return { error: "Sign in to propose a bounty." };
  const title = str(fd.get("title"));
  const description = str(fd.get("description"));
  const criteria = str(fd.get("criteria"));
  const amount = optInt(fd.get("amount"));
  const kind = str(fd.get("kind")) === "prize" ? "prize" : "bounty";
  if (title.length < 3) return { error: "Give it a title.", fieldErrors: { title: "Required" } };
  if (!description || !criteria) return { error: "Description and criteria are required." };
  if (amount == null || amount < 0) return { error: "Amount must be a whole number of euros.", fieldErrors: { amount: "Invalid" } };
  const [row] = await db
    .insert(bounties)
    .values({ title, description, criteria, amount, kind, sponsorName: optStr(fd.get("sponsorName")), challengeId: optStr(fd.get("challengeId")), createdById: u.id })
    .returning({ id: bounties.id });
  await logActivity({ actorId: u.id, verb: "proposed", targetType: "bounty", targetId: row.id, summary: `proposed ${kind} “${title}”`, href: "/funding/bounties" });
  refresh("/funding/bounties");
  return { ok: true, message: "Proposed. Organisers will look for funding." };
}

export async function setBountyStatus(fd: FormData) {
  const u = await steward();
  if (!u) throw new Error("Only organisers can do this.");
  const id = str(fd.get("id"));
  const status = oneOf(BOUNTY_STATUSES, str(fd.get("status")));
  if (!id || !status) return;
  const [row] = await db.update(bounties).set({ status, updatedAt: new Date() }).where(eq(bounties.id, id)).returning({ title: bounties.title });
  if (row) await logActivity({ actorId: u.id, verb: "updated", targetType: "bounty", targetId: id, summary: `moved “${row.title}” to ${status}`, href: "/funding/bounties" });
  refresh("/funding/bounties");
}
