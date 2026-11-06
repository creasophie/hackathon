"use server";

import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { users } from "@/db/schema";
import type { ActionState } from "@/lib/action";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createSession, destroySession, getCurrentUser } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import { slugify, str } from "@/lib/utils";
import { parseProfile, safeNext } from "@/lib/people";
import { consumeToken, sendResetEmail, sendVerificationEmail } from "@/lib/email";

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

export async function registerAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const name = str(fd.get("name"));
  const email = str(fd.get("email")).toLowerCase();
  const password = typeof fd.get("password") === "string" ? (fd.get("password") as string) : "";
  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Tell us your name.";
  if (!EMAIL_RE.test(email)) fieldErrors.email = "Enter a valid email address.";
  if (password.length < 8) fieldErrors.password = "Use at least 8 characters.";
  const profile = parseProfile(fd);
  if (profile.participationRoles.length === 0) fieldErrors.participationRoles = "Pick at least one way to take part.";
  if (Object.keys(fieldErrors).length) return { error: "Please fix the highlighted fields.", fieldErrors };

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) return { error: "An account with this email already exists. Sign in instead.", fieldErrors: { email: "Already registered." } };

  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(users);
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const platformRole = n === 0 || admins.includes(email) ? "admin" : "member";

  const handle = await uniqueHandle(name);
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
        ...profile,
      })
      .returning({ id: users.id });
    userId = u.id;
  } catch (e) {
    console.error("register failed", e);
    return { error: "Could not create your account. Try a different email." };
  }
  await createSession(userId);
  await sendVerificationEmail({ id: userId, email, name });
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
  if (name.length < 2) return { error: "Please fix the highlighted fields.", fieldErrors: { name: "Tell us your name." } };
  const profile = parseProfile(fd);
  await db
    .update(users)
    .set({ name: name.slice(0, 120), ...profile, isPublic: fd.get("isPublic") === "on", updatedAt: new Date() })
    .where(eq(users.id, me.id));
  await logActivity({ actorId: me.id, verb: "updated", targetType: "user", targetId: me.id, summary: "updated their profile", href: `/people/${me.handle}` });
  revalidatePath("/me");
  revalidatePath("/people");
  revalidatePath(`/people/${me.handle}`);
  return { ok: true, message: "Profile saved." };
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
