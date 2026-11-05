"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { challenges, groupMembers, groups, programmeSessions, speakers, themes } from "@/db/schema";
import type { ChallengeStatus, SessionKind, SpeakerStatus, ThemeStatus } from "@/db/schema";
import { getCurrentUser, isSteward } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import type { ActionState } from "@/lib/action";
import { optInt, optStr, parseList, str, uniqueSlug } from "@/lib/utils";
import { CHALLENGE_STATUSES, SESSION_KINDS, SPEAKER_STATUSES } from "@/lib/programme";

const SIGN_IN = "Sign in to take part.";
const STEWARD = "Only stewards can do this.";

export async function proposeTheme(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: SIGN_IN };
  const title = str(fd.get("title"));
  const tagline = str(fd.get("tagline"));
  const description = str(fd.get("description"));
  if (title.length < 3) return { error: "Give the theme a title." };
  if (tagline.length < 3) return { error: "Add a one-line tagline." };
  if (description.length < 10) return { error: "Describe the theme in a few sentences." };
  const slug = uniqueSlug(title);
  const [row] = await db.insert(themes).values({ slug, title, tagline, description, proposedById: user.id, sortOrder: 100 }).returning({ id: themes.id });
  await logActivity({ actorId: user.id, verb: "proposed", targetType: "theme", targetId: row.id, summary: `proposed the theme “${title}”`, href: `/programme/themes/${slug}` });
  revalidatePath("/programme", "layout");
  return { ok: true, message: "Theme proposed. Others can now upvote and discuss it.", id: row.id };
}

export async function setThemeStatus(fd: FormData) {
  const user = await getCurrentUser();
  if (!isSteward(user)) throw new Error(STEWARD);
  const id = str(fd.get("id"));
  const status = str(fd.get("status")) as ThemeStatus;
  if (!["proposed", "adopted", "archived"].includes(status)) throw new Error("Invalid status");
  const [t] = await db.update(themes).set({ status }).where(eq(themes.id, id)).returning();
  if (t) await logActivity({ actorId: user!.id, verb: status === "adopted" ? "adopted" : "updated", targetType: "theme", targetId: id, summary: `set theme “${t.title}” to ${status}`, href: `/programme/themes/${t.slug}` });
  revalidatePath("/programme", "layout");
}

export async function submitChallenge(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: SIGN_IN };
  const title = str(fd.get("title"));
  let question = str(fd.get("question"));
  const description = str(fd.get("description"));
  if (title.length < 3) return { error: "Give the challenge a title." };
  if (question.length < 10) return { error: "Phrase the challenge as a “How might we…” question." };
  if (!/^how might we/i.test(question)) question = `How might we ${question.charAt(0).toLowerCase()}${question.slice(1)}`;
  if (description.length < 10) return { error: "Add a short description." };
  const themeId = optStr(fd.get("themeId"));
  const slug = uniqueSlug(title);
  const [row] = await db
    .insert(challenges)
    .values({
      slug,
      title,
      question,
      description,
      themeId,
      context: optStr(fd.get("context")),
      ownerName: optStr(fd.get("ownerName")),
      ownerId: user.id,
      skillsNeeded: parseList(fd.get("skills")),
      status: "draft",
    })
    .returning({ id: challenges.id });
  await logActivity({ actorId: user.id, verb: "submitted", targetType: "challenge", targetId: row.id, summary: `submitted the challenge “${title}”`, href: `/programme/challenges/${slug}` });
  revalidatePath("/programme", "layout");
  redirect(`/programme/challenges/${slug}`);
}

export async function setChallengeStatus(fd: FormData) {
  const user = await getCurrentUser();
  const id = str(fd.get("id"));
  const status = str(fd.get("status")) as ChallengeStatus;
  if (!CHALLENGE_STATUSES.includes(status)) throw new Error("Invalid status");
  const [c] = await db.select().from(challenges).where(eq(challenges.id, id)).limit(1);
  if (!c || !user || !(isSteward(user) || c.ownerId === user.id)) throw new Error(STEWARD);
  await db.update(challenges).set({ status, updatedAt: new Date() }).where(eq(challenges.id, id));
  await logActivity({ actorId: user.id, verb: "updated", targetType: "challenge", targetId: id, summary: `moved challenge “${c.title}” to ${status.replace("_", " ")}`, href: `/programme/challenges/${c.slug}` });
  revalidatePath("/programme", "layout");
}

export async function startTeam(fd: FormData) {
  const user = await getCurrentUser();
  const challengeId = str(fd.get("challengeId"));
  const [c] = await db.select().from(challenges).where(eq(challenges.id, challengeId)).limit(1);
  if (!c) throw new Error("Challenge not found");
  if (!user) redirect(`/login?next=${encodeURIComponent(`/programme/challenges/${c.slug}`)}`);
  const name = str(fd.get("name")) || `Team · ${c.title}`;
  const slug = uniqueSlug(name);
  const [g] = await db
    .insert(groups)
    .values({
      slug,
      name,
      kind: "hackathon_team",
      purpose: c.question,
      challengeId: c.id,
      lookingFor: c.skillsNeeded.length ? c.skillsNeeded.join(", ") : null,
      createdById: user.id,
    })
    .returning({ id: groups.id });
  await db.insert(groupMembers).values({ groupId: g.id, userId: user.id, role: "lead" }).onConflictDoNothing();
  await logActivity({ actorId: user.id, verb: "started", targetType: "group", targetId: g.id, summary: `started a team for “${c.title}”`, href: `/groups/${slug}` });
  revalidatePath(`/programme/challenges/${c.slug}`);
  revalidatePath("/groups");
  redirect(`/groups/${slug}`);
}

export async function suggestSpeaker(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: SIGN_IN };
  const name = str(fd.get("name"));
  const expertise = str(fd.get("expertise"));
  if (name.length < 2) return { error: "Who are you suggesting?" };
  if (expertise.length < 3) return { error: "What is their expertise?" };
  const link = optStr(fd.get("link"));
  if (link && !/^https?:\/\//i.test(link)) return { error: "The link should start with http:// or https://" };
  const [row] = await db
    .insert(speakers)
    .values({ name, expertise, affiliation: optStr(fd.get("affiliation")), why: optStr(fd.get("why")), link, suggestedById: user.id })
    .returning({ id: speakers.id });
  await logActivity({ actorId: user.id, verb: "suggested", targetType: "speaker", targetId: row.id, summary: `suggested ${name} as expert/speaker`, href: "/programme/speakers" });
  revalidatePath("/programme", "layout");
  return { ok: true, message: "Thanks. Stewards will reach out once the suggestion gathers support." };
}

export async function setSpeakerStatus(fd: FormData) {
  const user = await getCurrentUser();
  if (!isSteward(user)) throw new Error(STEWARD);
  const id = str(fd.get("id"));
  const status = str(fd.get("status")) as SpeakerStatus;
  if (!SPEAKER_STATUSES.includes(status)) throw new Error("Invalid status");
  const [s] = await db.update(speakers).set({ status }).where(eq(speakers.id, id)).returning();
  if (s) await logActivity({ actorId: user!.id, verb: "updated", targetType: "speaker", targetId: id, summary: `marked speaker ${s.name} as ${status}`, href: "/programme/speakers" });
  revalidatePath("/programme", "layout");
}

export async function proposeSession(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: SIGN_IN };
  const title = str(fd.get("title"));
  const description = str(fd.get("description"));
  const kind = str(fd.get("kind")) as SessionKind;
  if (title.length < 3) return { error: "Give the session a title." };
  if (description.length < 10) return { error: "Describe what happens in the session." };
  if (!SESSION_KINDS.includes(kind)) return { error: "Pick a session kind." };
  const [row] = await db
    .insert(programmeSessions)
    .values({ title, description, kind, hostName: optStr(fd.get("hostName")) ?? user.name, hostId: user.id, proposedById: user.id })
    .returning({ id: programmeSessions.id });
  await logActivity({ actorId: user.id, verb: "proposed", targetType: "session", targetId: row.id, summary: `proposed the session “${title}”`, href: "/programme/schedule" });
  revalidatePath("/programme", "layout");
  return { ok: true, message: "Session proposed. Upvotes help stewards decide what goes in the programme." };
}

export async function scheduleSession(fd: FormData) {
  const user = await getCurrentUser();
  if (!isSteward(user)) throw new Error(STEWARD);
  const id = str(fd.get("id"));
  const intent = str(fd.get("intent"));
  const time = /^\d{2}:\d{2}$/;
  let patch: Partial<typeof programmeSessions.$inferInsert>;
  if (intent === "accept") patch = { status: "accepted" };
  else if (intent === "decline") patch = { status: "declined" };
  else if (intent === "unschedule") patch = { status: "accepted", day: null, startTime: null, endTime: null, room: null };
  else {
    const day = optInt(fd.get("day"));
    const startTime = str(fd.get("startTime"));
    const endTime = str(fd.get("endTime"));
    if (!day || day < 1 || day > 3 || !time.test(startTime) || (endTime && !time.test(endTime))) throw new Error("Pick a day (1-3) and start time.");
    patch = { status: "scheduled", day, startTime, endTime: endTime || null, room: optStr(fd.get("room")) };
  }
  const [s] = await db.update(programmeSessions).set(patch).where(eq(programmeSessions.id, id)).returning();
  if (s) await logActivity({ actorId: user!.id, verb: intent === "schedule" ? "scheduled" : "updated", targetType: "session", targetId: id, summary: intent === "schedule" ? `scheduled “${s.title}” on day ${s.day} at ${s.startTime}` : `marked session “${s.title}” as ${s.status}`, href: "/programme/schedule" });
  revalidatePath("/programme", "layout");
}
