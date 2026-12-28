"use server";

import { randomBytes } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { invitations, joinRequests, users } from "@/db/schema";
import type { ActionState } from "@/lib/action";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createSession, destroySession, getCurrentUser, isSteward } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import { optInt, optStr, optUuid, slugify, str } from "@/lib/utils";
import { parsePrivacy, parseProfile, profileErrors, safeNext } from "@/lib/people";
import { MEMBERS_CAN_INVITE, MEMBER_INVITE_QUOTA, claimInvitation, createInvitation, findOpenInvitation, releaseInvitation } from "@/lib/invitations";
import { appUrl, consumeToken, emailEnabled, sendInvitationEmail, sendResetEmail, sendVerificationEmail } from "@/lib/email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function uniqueHandle(name: string) {
  const base = slugify(name).slice(0, 40) || "member";
  let candidate = base;
  for (let i = 0; i < 6; i++) {
    const [hit] = await db.select({ id: users.id }).from(users).where(eq(users.handle, candidate)).limit(1);
    if (!hit) return candidate;
    candidate = `${base}-${Math.random().toString(36).slice(2, 6)}`;
  }
  return `${base}-${randomBytes(4).toString("hex")}`;
}

/** A handle never reveals a hidden name: people who show expertise only get a random one. */
async function handleFor(name: string, showName: boolean) {
  if (showName) return uniqueHandle(name);
  for (let i = 0; i < 6; i++) {
    const candidate = `member-${randomBytes(3).toString("hex")}`;
    const [hit] = await db.select({ id: users.id }).from(users).where(eq(users.handle, candidate)).limit(1);
    if (!hit) return candidate;
  }
  return `member-${randomBytes(6).toString("hex")}`;
}

/**
 * Joining is by invitation. The very first account (bootstrap) and addresses in ADMIN_EMAILS
 * need none; everyone else needs a valid link, whose email (if set) must match.
 */
export async function registerAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const name = str(fd.get("name"));
  const email = str(fd.get("email")).toLowerCase();
  const password = typeof fd.get("password") === "string" ? (fd.get("password") as string) : "";
  const token = str(fd.get("invite"));
  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Tell us your name.";
  const attending = str(fd.get("attending"));
  if (!["yes", "no", "maybe"].includes(attending)) fieldErrors.attending = "Please choose one.";
  if (!EMAIL_RE.test(email)) fieldErrors.email = "Enter a valid email address.";
  if (password.length < 8) fieldErrors.password = "Use at least 8 characters.";
  const profile = parseProfile(fd);
  Object.assign(fieldErrors, profileErrors(profile));
  const privacy = parsePrivacy(fd);
  if (fd.get("consent") !== "on") fieldErrors.consent = "Please confirm that you understand how your information is used.";
  if (Object.keys(fieldErrors).length) return { error: "Please fix the highlighted fields.", fieldErrors };
  const bio = optStr(fd.get("bio"))?.slice(0, 1200) ?? null;
  const motivation = optStr(fd.get("motivation"))?.slice(0, 1500) ?? null;

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) return { error: "An account with this email already exists. Sign in instead.", fieldErrors: { email: "Already registered." } };

  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(users);
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const bootstrap = n === 0 || admins.includes(email);
  const platformRole = bootstrap ? "admin" : "member";

  let invitation: Awaited<ReturnType<typeof claimInvitation>> | null = null;
  if (!bootstrap) {
    const open = await findOpenInvitation(token);
    if (!open) return { error: "This invitation is no longer valid. Ask the person who invited you for a new link." };
    if (open.invitation.email && open.invitation.email !== email) {
      return { error: "Please fix the highlighted fields.", fieldErrors: { email: "This invitation is for a different email address." } };
    }
    invitation = await claimInvitation(token);
    if (!invitation) return { error: "This invitation has just been used up. Ask for a new link." };
  }

  const handle = await handleFor(name, privacy.showName);
  let userId: string;
  try {
    const [u] = await db
      .insert(users)
      .values({
        name: name.slice(0, 120),
        email,
        passwordHash: await hashPassword(password),
        handle,
        platformRole,
        avatarSeed: randomBytes(8).toString("hex"),
        isPublic: fd.get("isPublic") === "on",
        ...privacy,
        bio,
        motivation,
        attendingHackathon: attending,
        consentAt: new Date(),
        invitedById: invitation?.invitedById ?? null,
        invitationId: invitation?.id ?? null,
        ...profile,
      })
      .returning({ id: users.id });
    userId = u.id;
  } catch (e) {
    console.error("register failed", e);
    if (invitation) await releaseInvitation(invitation.id);
    return { error: "Could not create your account. Try a different email." };
  }
  await createSession(userId);
  if (emailEnabled()) await sendVerificationEmail({ id: userId, email, name });
  await logActivity({ actorId: userId, verb: "joined", targetType: "user", targetId: userId, summary: `joined as ${profile.participationRoles.join(", ")}`, href: `/people/${handle}` });
  revalidatePath("/people");
  revalidatePath("/");
  const next = safeNext(fd.get("next"), "");
  redirect(next || "/me?welcome=1");
}

export async function loginAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const email = str(fd.get("email")).toLowerCase();
  const password = typeof fd.get("password") === "string" ? (fd.get("password") as string) : "";
  const generic = { error: "That email and password don't match an account." };
  if (!email || !password) return generic;
  const [u] = await db.select({ id: users.id, hash: users.passwordHash }).from(users).where(eq(users.email, email)).limit(1);
  if (!u || !(await verifyPassword(password, u.hash))) return generic;
  await createSession(u.id);
  redirect(safeNext(fd.get("next"), "/me"));
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function updateProfileAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await getCurrentUser();
  if (!me) return { error: "Please sign in again." };
  const name = str(fd.get("name"));
  const profile = parseProfile(fd);
  const fieldErrors = profileErrors(profile);
  if (name.length < 2) fieldErrors.name = "Tell us your name.";
  if (Object.keys(fieldErrors).length) return { error: "Please fix the highlighted fields.", fieldErrors };
  const privacy = parsePrivacy(fd);
  // Switching between name and expertise-only also switches the handle, so the address never reveals a hidden name.
  const handle = privacy.showName !== me.showName ? await handleFor(name, privacy.showName) : me.handle;
  await db
    .update(users)
    .set({ name: name.slice(0, 120), ...profile, ...privacy, handle, isPublic: fd.get("isPublic") === "on", updatedAt: new Date() })
    .where(eq(users.id, me.id));
  await logActivity({ actorId: me.id, verb: "updated", targetType: "user", targetId: me.id, summary: "updated their profile", href: `/people/${me.handle}` });
  revalidatePath("/me");
  revalidatePath("/people");
  revalidatePath(`/people/${me.handle}`);
  if (handle !== me.handle) revalidatePath(`/people/${handle}`);
  return { ok: true, message: "Profile saved." };
}

/** Change the answer to "are you taking part in the hackathon?" (yes | no | maybe). */
export async function setAttendingAction(fd: FormData) {
  const me = await getCurrentUser();
  if (!me) return;
  const v = str(fd.get("attending"));
  if (!["yes", "no", "maybe"].includes(v)) return;
  await db.update(users).set({ attendingHackathon: v }).where(eq(users.id, me.id));
  revalidatePath("/me");
}

/** The first profile form asked much more. Let people remove those older details themselves. */
export async function clearLegacyProfileAction() {
  const me = await getCurrentUser();
  if (!me) return;
  await db
    .update(users)
    .set({ headline: null, bio: null, location: null, skills: [], interests: [], motivation: null, availability: null, lookingForTeam: false })
    .where(eq(users.id, me.id));
  revalidatePath("/me");
  revalidatePath(`/people/${me.handle}`);
}

/**
 * Anyone signed in can invite: stewards and admins without limit, members up to
 * MEMBER_INVITE_QUOTA personal (single-use) links. The link is shown once; email is sent when configured.
 */
export async function createInvitationAction(_prev: ActionState, fd: FormData): Promise<ActionState & { link?: string; emailed?: boolean }> {
  const me = await getCurrentUser();
  if (!me) return { error: "Sign in to invite people." };
  const steward = isSteward(me);
  if (!steward && !MEMBERS_CAN_INVITE) return { error: "For now only the core group can invite people." };
  const email = optStr(fd.get("email"))?.toLowerCase() ?? null;
  if (email && !EMAIL_RE.test(email)) return { error: "Please fix the highlighted fields.", fieldErrors: { email: "Enter a valid email address, or leave it empty." } };
  const maxUses = steward ? Math.min(Math.max(optInt(fd.get("maxUses")) ?? 1, 1), 100) : 1;
  const days = Math.min(Math.max(optInt(fd.get("days")) ?? 30, 1), 365);
  if (email && maxUses > 1) return { error: "Please fix the highlighted fields.", fieldErrors: { maxUses: "A link for one email address can be used once." } };
  if (email) {
    const [taken] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (taken) return { error: "Please fix the highlighted fields.", fieldErrors: { email: "This person already has an account." } };
  }
  const name = optStr(fd.get("name"))?.slice(0, 120) ?? null;
  const note = optStr(fd.get("note"))?.slice(0, 500) ?? null;
  const roles = steward ? parseProfile(fd).participationRoles : [];
  const created = await createInvitation({ email, name, roles, note, maxUses, days, invitedById: me.id, quota: steward ? undefined : MEMBER_INVITE_QUOTA });
  if (!created) return { error: `You have used your ${MEMBER_INVITE_QUOTA} invitations. A steward can invite more people.` };
  const { token, invitation } = created;
  const link = `${await appUrl()}/join?invite=${token}`;
  const emailed = email && emailEnabled() ? await sendInvitationEmail({ email, name, inviterName: me.name, note, link }) : false;
  await logActivity({ actorId: me.id, verb: "invited", targetType: "user", targetId: invitation.id, summary: name ? `invited ${name}` : "created an invitation link", href: "/people/invite" });
  revalidatePath("/people/invite");
  return { ok: true, message: emailed ? `Invitation sent to ${email}.` : "Invitation created. Copy the link now: it is shown only once.", link, emailed };
}

export async function revokeInvitationAction(fd: FormData) {
  const me = await getCurrentUser();
  if (!me) throw new Error("Sign in first.");
  const id = optUuid(fd.get("id"));
  if (!id) return;
  // Stewards may revoke any invitation; members only their own.
  const own = isSteward(me) ? undefined : eq(invitations.invitedById, me.id);
  await db.update(invitations).set({ revokedAt: new Date() }).where(and(eq(invitations.id, id), isNull(invitations.revokedAt), own));
  revalidatePath("/people/invite");
}

/** Admins appoint or revoke stewards (and other admins). Logged publicly for transparency. */
export async function setPlatformRoleAction(fd: FormData) {
  const me = await getCurrentUser();
  if (!me || me.platformRole !== "admin") throw new Error("Only admins can change roles.");
  const userId = str(fd.get("userId"));
  const role = str(fd.get("role"));
  if (!["member", "steward", "admin"].includes(role)) throw new Error("Unknown role.");
  if (userId === me.id && role !== "admin") throw new Error("You cannot remove your own admin role.");
  const [u] = await db
    .update(users)
    .set({ platformRole: role as "member" | "steward" | "admin" })
    .where(eq(users.id, userId))
    .returning({ name: users.name, handle: users.handle });
  if (!u) return;
  await logActivity({
    actorId: me.id,
    verb: "changed role of",
    targetType: "user",
    targetId: userId,
    summary: `made ${u.name} ${role === "member" ? "a member" : `a${role === "admin" ? "n" : ""} ${role}`}`,
    href: `/people/${u.handle}`,
  });
  revalidatePath(`/people/${u.handle}`);
  revalidatePath("/people");
}

/** Resend the verification email to the signed-in user. */
export async function resendVerificationAction(_prev: ActionState, _fd: FormData): Promise<ActionState> {
  const me = await getCurrentUser();
  if (!me) return { error: "Sign in first." };
  if (me.emailVerifiedAt) return { ok: true, message: "Your email is already confirmed." };
  const sent = await sendVerificationEmail(me);
  return sent ? { ok: true, message: `Sent. Check ${me.email}.` } : { error: "We couldn't send the email right now. Try again later." };
}

/** Always answers the same way, so it can't be used to discover which emails have accounts. */
export async function forgotPasswordAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const email = str(fd.get("email")).toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address.", fieldErrors: { email: "Enter a valid email address." } };
  const [u] = await db.select({ id: users.id, email: users.email }).from(users).where(eq(users.email, email)).limit(1);
  if (u) await sendResetEmail(u);
  return { ok: true, message: "If an account exists for that address, a reset link is on its way. It is valid for one hour." };
}

export async function resetPasswordAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const token = str(fd.get("token"));
  const password = typeof fd.get("password") === "string" ? (fd.get("password") as string) : "";
  if (password.length < 8) return { error: "Use at least 8 characters.", fieldErrors: { password: "Use at least 8 characters." } };
  const userId = await consumeToken(token, "reset");
  if (!userId) return { error: "This reset link is invalid or has expired. Request a new one." };
  // A working reset link proves control of the inbox, so the email counts as verified too.
  const [u] = await db
    .update(users)
    .set({ passwordHash: await hashPassword(password), emailVerifiedAt: sql`coalesce(${users.emailVerifiedAt}, now())` })
    .where(eq(users.id, userId))
    .returning({ id: users.id });
  if (!u) return { error: "Account not found." };
  await createSession(u.id);
  redirect("/me?reset=1");
}

/**
 * Anyone can ask to join. Nothing is created except the request: a steward reads it and, if it
 * is approved, an invitation is sent to the address. The reply is the same whether or not the
 * address is already known, so the form cannot be used to find out who is on the platform.
 */
export async function requestJoinAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (str(fd.get("website"))) return { ok: true, message: "Thank you." }; // honeypot: bots fill every field
  const name = str(fd.get("name"));
  const email = str(fd.get("email")).toLowerCase();
  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Tell us your name.";
  if (!EMAIL_RE.test(email)) fieldErrors.email = "Enter a valid email address.";
  const profile = parseProfile(fd);
  if (profile.disciplines.length === 0) fieldErrors.disciplines = "Pick at least one field.";
  if (fd.get("consent") !== "on") fieldErrors.consent = "Please confirm that you understand how your information is used.";
  if (Object.keys(fieldErrors).length) return { error: "Please fix the highlighted fields.", fieldErrors };

  const privacy = parsePrivacy(fd);
  const [known] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  const [pending] = await db
    .select({ id: joinRequests.id })
    .from(joinRequests)
    .where(and(eq(joinRequests.email, email), eq(joinRequests.status, "pending")))
    .limit(1);
  if (!known && !pending) {
    await db.insert(joinRequests).values({
      name: name.slice(0, 120),
      email,
      about: optStr(fd.get("about"))?.slice(0, 1200) ?? null,
      disciplines: profile.disciplines,
      extra: optStr(fd.get("extra"))?.slice(0, 1500) ?? null,
      ...privacy,
      consentAt: new Date(),
    });
    revalidatePath("/people/requests");
  }
  return { ok: true, message: "Thank you. A steward will read your request. If it is approved, an invitation arrives by email." };
}

/** Stewards approve a request: an invitation is created for that address and sent. */
export async function approveJoinRequestAction(_prev: ActionState, fd: FormData): Promise<ActionState & { link?: string }> {
  const me = await getCurrentUser();
  if (!me || !isSteward(me)) return { error: "Only stewards can approve requests." };
  const id = optUuid(fd.get("id"));
  if (!id) return { error: "Unknown request." };
  const [req] = await db.select().from(joinRequests).where(and(eq(joinRequests.id, id), eq(joinRequests.status, "pending"))).limit(1);
  if (!req) return { error: "This request was already handled." };
  const [taken] = await db.select({ id: users.id }).from(users).where(eq(users.email, req.email)).limit(1);
  if (taken) {
    await db.update(joinRequests).set({ status: "declined", decidedById: me.id, decidedAt: new Date() }).where(eq(joinRequests.id, id));
    revalidatePath("/people/requests");
    return { error: "This person already has an account. The request was closed." };
  }
  const created = await createInvitation({ email: req.email, name: req.name, roles: [], note: null, maxUses: 1, days: 30, invitedById: me.id });
  if (!created) return { error: "Could not create the invitation." };
  await db
    .update(joinRequests)
    .set({ status: "approved", decidedById: me.id, decidedAt: new Date(), invitationId: created.invitation.id })
    .where(eq(joinRequests.id, id));
  const link = `${await appUrl()}/join?invite=${created.token}`;
  const emailed = emailEnabled() ? await sendInvitationEmail({ email: req.email, name: req.name, inviterName: me.name, note: null, link }) : false;
  await logActivity({ actorId: me.id, verb: "invited", targetType: "user", targetId: created.invitation.id, summary: "approved a request to join", href: "/people/requests" });
  // No revalidatePath here: the card must stay on screen to show the one-time link or the confirmation.
  return emailed
    ? { ok: true, message: `Approved. The invitation was sent to ${req.email}.` }
    : { ok: true, message: `Approved. Email is not set up here, so send this link to ${req.email} yourself. It is shown only once.`, link };
}

export async function declineJoinRequestAction(fd: FormData) {
  const me = await getCurrentUser();
  if (!me || !isSteward(me)) throw new Error("Only stewards can decline requests.");
  const id = optUuid(fd.get("id"));
  if (!id) return;
  await db
    .update(joinRequests)
    .set({ status: "declined", decidedById: me.id, decidedAt: new Date() })
    .where(and(eq(joinRequests.id, id), eq(joinRequests.status, "pending")));
  revalidatePath("/people/requests");
}
