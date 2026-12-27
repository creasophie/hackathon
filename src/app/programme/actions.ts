"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { challenges, groupMembers, groups, programmeSessions, speakers, themeSpeakers, themes, users } from "@/db/schema";
import type { ChallengeStatus, SessionKind, SpeakerStatus, ThemeStatus } from "@/db/schema";
import { getCurrentUser, isSteward } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import type { ActionState } from "@/lib/action";
import { optInt, optStr, optUuid, parseList, str, uniqueSlug } from "@/lib/utils";
import { CHALLENGE_STATUSES, SESSION_KINDS, SPEAKER_STATUSES, getThemeById } from "@/lib/programme";
import { DISCIPLINES, METHOD_STAGES, type MethodStage } from "@/lib/taxonomy";

const SIGN_IN = "Sign in to take part.";
const STEWARD = "Only stewards can do this.";

/**
 * Share a theme, problem or challenge. Deliberately low-threshold: a title and a sentence or two.
 * Any invited member can do this, whether or not they join the hackathon itself.
 */
export async function suggestTheme(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: SIGN_IN };
  const title = str(fd.get("title"));
  const description = str(fd.get("description"));
  const fieldErrors: Record<string, string> = {};
  if (title.length < 3) fieldErrors.title = "Give it a short title.";
  if (title.length > 140) fieldErrors.title = "Keep the title under 140 characters.";
  if (description.length < 10) fieldErrors.description = "One or two sentences about the problem or opportunity.";
  if (description.length > 1200) fieldErrors.description = "A short description is enough (max 1200 characters).";
  const discipline = optStr(fd.get("discipline"));
  if (discipline && !(DISCIPLINES as readonly string[]).includes(discipline)) fieldErrors.discipline = "Pick a field from the list.";
  const parentId = optUuid(fd.get("parentId"));
  if (parentId) {
    const parent = await getThemeById(parentId);
    if (!parent || parent.parentId) fieldErrors.parentId = "Pick one of the main themes.";
  }
  if (Object.keys(fieldErrors).length) return { error: "Please fix the highlighted fields.", fieldErrors };
  const slug = uniqueSlug(title);
  const [row] = await db
    .insert(themes)
    .values({ slug, title, description, discipline, parentId, expertise: optStr(fd.get("expertise"))?.slice(0, 600) ?? null, proposedById: user.id, creditName: fd.get("creditName") === "on", sortOrder: 100 })
    .returning({ id: themes.id });
  await logActivity({ actorId: user.id, verb: "shared", targetType: "theme", targetId: row.id, summary: `shared the theme “${title}”`, href: `/themes/${slug}` });
  revalidatePath("/themes", "layout");
  revalidatePath("/programme");
  return { ok: true, message: "Thank you. It's on the list: others can support it, and the organisers will review it.", id: row.id };
}

/** Organisers review a submission: select (adopt) or park it, group it under a theme, set its field, leave a note. */
export async function curateTheme(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!isSteward(user)) return { error: STEWARD };
  const id = str(fd.get("id"));
  const theme = await getThemeById(id);
  if (!theme) return { error: "Theme not found." };
  const status = str(fd.get("status")) as ThemeStatus;
  if (!["proposed", "adopted", "archived"].includes(status)) return { error: "Pick a status." };
  const discipline = optStr(fd.get("discipline"));
  if (discipline && !(DISCIPLINES as readonly string[]).includes(discipline)) return { error: "Pick a field from the list." };
  const parentId = optUuid(fd.get("parentId"));
  if (parentId) {
    if (parentId === id) return { error: "A theme cannot be grouped under itself." };
    const parent = await getThemeById(parentId);
    if (!parent || parent.parentId) return { error: "Group it under one of the main themes." };
    const [child] = await db.select({ id: themes.id }).from(themes).where(eq(themes.parentId, id)).limit(1);
    if (child) return { error: "This theme has its own subthemes, so it stays a main theme." };
  }
  const tagline = optStr(fd.get("tagline"))?.slice(0, 200) ?? null;
  await db.update(themes).set({ status, discipline, parentId, curatorNote: optStr(fd.get("curatorNote"))?.slice(0, 1000) ?? null, tagline }).where(eq(themes.id, id));
  const changed = status !== theme.status ? ` and ${status === "adopted" ? "selected it for the hackathon" : status === "archived" ? "parked it" : "put it back for review"}` : "";
  await logActivity({ actorId: user!.id, verb: status === "adopted" && theme.status !== "adopted" ? "adopted" : "curated", targetType: "theme", targetId: id, summary: `reviewed the theme “${theme.title}”${changed}`, href: `/themes/${theme.slug}` });
  revalidatePath("/themes", "layout");
  revalidatePath("/programme");
  return { ok: true, message: "Saved." };
}

/** Link or unlink an expert to a theme (organisers, or the expert themselves). */
export async function setThemeExpert(fd: FormData) {
  const user = await getCurrentUser();
  const themeId = str(fd.get("themeId"));
  const speakerId = str(fd.get("speakerId"));
  const intent = str(fd.get("intent"));
  const theme = await getThemeById(themeId);
  const [sp] = theme && /^[0-9a-f-]{36}$/i.test(speakerId) ? await db.select().from(speakers).where(eq(speakers.id, speakerId)).limit(1) : [];
  if (!sp || !theme) throw new Error("Not found");
  if (!user || !(isSteward(user) || sp.userId === user.id)) throw new Error(STEWARD);
  if (intent === "unlink") {
    await db.delete(themeSpeakers).where(and(eq(themeSpeakers.themeId, themeId), eq(themeSpeakers.speakerId, speakerId)));
  } else {
    await db.insert(themeSpeakers).values({ themeId, speakerId }).onConflictDoNothing();
    await logActivity({ actorId: user.id, verb: "linked", targetType: "theme", targetId: themeId, summary: `linked ${sp.name} to the theme “${theme.title}”`, href: `/themes/${theme.slug}` });
  }
  revalidatePath(`/themes/${theme.slug}`);
  revalidatePath(`/experts/${speakerId}`);
  revalidatePath("/themes");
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

function expertFields(fd: FormData) {
  const link = optStr(fd.get("link"));
  return {
    values: {
      expertise: str(fd.get("expertise")).slice(0, 300),
      affiliation: optStr(fd.get("affiliation"))?.slice(0, 160) ?? null,
      why: optStr(fd.get("why"))?.slice(0, 1000) ?? null,
      talkTitle: optStr(fd.get("talkTitle"))?.slice(0, 200) ?? null,
      context: optStr(fd.get("context"))?.slice(0, 3000) ?? null,
      link,
    },
    error: link && !/^https?:\/\//i.test(link) ? "The link should start with http:// or https://" : null,
  };
}

/** Suggest someone else as an expert or speaker. Organisers reach out; only people who said yes are shown as confirmed. */
export async function suggestSpeaker(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: SIGN_IN };
  const name = str(fd.get("name"));
  const { values, error } = expertFields(fd);
  if (name.length < 2) return { error: "Who are you suggesting?" };
  if (values.expertise.length < 3) return { error: "What is their expertise?" };
  if (error) return { error };
  const [row] = await db.insert(speakers).values({ name, ...values, suggestedById: user.id }).returning({ id: speakers.id });
  await logActivity({ actorId: user.id, verb: "suggested", targetType: "speaker", targetId: row.id, summary: `suggested ${name} as expert`, href: `/experts/${row.id}` });
  revalidatePath("/experts", "layout");
  revalidatePath("/programme");
  return { ok: true, message: "Thanks. The organisers will reach out." };
}

/** A member presents themselves as an expert: what they know, what they could open with, the context they bring. */
export async function offerExpertise(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: SIGN_IN };
  const { values, error } = expertFields(fd);
  if (values.expertise.length < 3) return { error: "Describe your expertise in a few words." };
  if (error) return { error };
  const [existing] = await db.select({ id: speakers.id }).from(speakers).where(eq(speakers.userId, user.id)).limit(1);
  if (existing) return { error: "You already have an expert page: edit it there." };
  const [row] = await db
    .insert(speakers)
    .values({ name: user.name, ...values, affiliation: values.affiliation ?? user.organisation, userId: user.id, suggestedById: user.id })
    .returning({ id: speakers.id });
  if (!user.participationRoles.includes("expert")) {
    await db.update(users).set({ participationRoles: [...user.participationRoles, "expert"] }).where(eq(users.id, user.id));
  }
  await logActivity({ actorId: user.id, verb: "joined", targetType: "speaker", targetId: row.id, summary: "added themselves as an expert", href: `/experts/${row.id}` });
  revalidatePath("/experts", "layout");
  redirect(`/experts/${row.id}`);
}

/** The expert themselves, or an organiser, edits the expert page. */
export async function updateExpert(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  const id = str(fd.get("id"));
  const [sp] = /^[0-9a-f-]{36}$/i.test(id) ? await db.select().from(speakers).where(eq(speakers.id, id)).limit(1) : [];
  if (!sp) return { error: "Not found." };
  if (!user || !(isSteward(user) || sp.userId === user.id)) return { error: STEWARD };
  const { values, error } = expertFields(fd);
  if (values.expertise.length < 3) return { error: "Describe the expertise in a few words." };
  if (error) return { error };
  await db.update(speakers).set(values).where(eq(speakers.id, id));
  revalidatePath(`/experts/${id}`);
  revalidatePath("/experts");
  return { ok: true, message: "Saved." };
}

export async function setSpeakerStatus(fd: FormData) {
  const user = await getCurrentUser();
  if (!isSteward(user)) throw new Error(STEWARD);
  const id = str(fd.get("id"));
  const status = str(fd.get("status")) as SpeakerStatus;
  if (!SPEAKER_STATUSES.includes(status)) throw new Error("Invalid status");
  const [s] = await db.update(speakers).set({ status }).where(eq(speakers.id, id)).returning();
  if (s) await logActivity({ actorId: user!.id, verb: "updated", targetType: "speaker", targetId: id, summary: `marked expert ${s.name} as ${status}`, href: `/experts/${id}` });
  revalidatePath("/experts", "layout");
  revalidatePath("/programme");
}

function stageOf(fd: FormData): MethodStage | null {
  const v = str(fd.get("stage"));
  return (METHOD_STAGES as readonly string[]).includes(v) ? (v as MethodStage) : null;
}

/**
 * Members propose ideas for the programme; organisers can add sessions directly
 * (with stage, expert, theme and time), which places them in the run of show at once.
 */
export async function proposeSession(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: SIGN_IN };
  const steward = isSteward(user);
  const title = str(fd.get("title"));
  const description = str(fd.get("description"));
  const kind = str(fd.get("kind")) as SessionKind;
  if (title.length < 3) return { error: "Give the session a title." };
  if (description.length < 10) return { error: "Describe what happens in the session." };
  if (!SESSION_KINDS.includes(kind)) return { error: "Pick a session kind." };
  const startTime = str(fd.get("startTime"));
  const endTime = str(fd.get("endTime"));
  const time = /^\d{2}:\d{2}$/;
  if (steward && startTime && (!time.test(startTime) || (endTime && !time.test(endTime)))) return { error: "Use HH:MM for times." };
  const scheduled = steward && !!startTime;
  const [row] = await db
    .insert(programmeSessions)
    .values({
      title,
      description,
      kind,
      stage: stageOf(fd),
      themeId: optUuid(fd.get("themeId")),
      speakerId: steward ? optUuid(fd.get("speakerId")) : null,
      hostName: optStr(fd.get("hostName")) ?? user.name,
      hostId: user.id,
      proposedById: user.id,
      ...(scheduled ? { status: "scheduled" as const, day: optInt(fd.get("day")) ?? 1, startTime, endTime: endTime || null, room: optStr(fd.get("room")) } : steward ? { status: "accepted" as const } : {}),
    })
    .returning({ id: programmeSessions.id });
  await logActivity({ actorId: user.id, verb: scheduled ? "scheduled" : "proposed", targetType: "session", targetId: row.id, summary: `${scheduled ? "added" : "proposed"} the session “${title}”`, href: "/programme" });
  revalidatePath("/programme", "layout");
  return { ok: true, message: scheduled ? "Added to the programme." : steward ? "Added; schedule it below when the time is known." : "Thanks! The organisers shape the programme and will look at your idea." };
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
    patch = { status: "scheduled", day, startTime, endTime: endTime || null, room: optStr(fd.get("room")), stage: stageOf(fd) };
  }
  const [s] = await db.update(programmeSessions).set(patch).where(eq(programmeSessions.id, id)).returning();
  if (s) await logActivity({ actorId: user!.id, verb: intent === "schedule" ? "scheduled" : "updated", targetType: "session", targetId: id, summary: intent === "schedule" ? `scheduled “${s.title}” on day ${s.day} at ${s.startTime}` : `marked session “${s.title}” as ${s.status}`, href: "/programme/schedule" });
  revalidatePath("/programme", "layout");
}
