import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { emailTokens } from "@/db/schema";

/** Email features (verification banner, password reset) only show once Resend is configured. */
export const emailEnabled = () => Boolean(process.env.RESEND_API_KEY);

const FROM = process.env.EMAIL_FROM ?? "World Peace Goes Public <noreply@notifications.fundtogether.app>";

/** Send a transactional email through the Resend HTTP API. Returns false (and logs) on failure. */
export async function sendEmail(to: string, subject: string, html: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error("sendEmail: RESEND_API_KEY is not set");
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [to], subject, html, text }),
    });
    if (!res.ok) console.error("sendEmail failed", res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error("sendEmail error", e);
    return false;
  }
}

export async function appUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

const sha = (t: string) => createHash("sha256").update(t).digest("hex");

/** Create a one-time token; only its hash is stored. */
export async function issueToken(userId: string, purpose: "verify" | "reset") {
  const token = randomBytes(32).toString("base64url");
  const ttl = purpose === "reset" ? 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
  await db.insert(emailTokens).values({ userId, purpose, tokenHash: sha(token), expiresAt: new Date(Date.now() + ttl) });
  return token;
}

/** Validate and consume a token. Returns the userId or null. */
export async function consumeToken(token: string, purpose: "verify" | "reset") {
  const [row] = await db
    .update(emailTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(emailTokens.tokenHash, sha(token)),
        eq(emailTokens.purpose, purpose),
        isNull(emailTokens.usedAt),
        gt(emailTokens.expiresAt, new Date()),
      ),
    )
    .returning({ userId: emailTokens.userId });
  return row?.userId ?? null;
}

function layout(title: string, body: string, cta: { href: string; label: string }) {
  return `<!doctype html><html><body style="margin:0;background:#fbfaf6;color:#15201c;font-family:Geneva,Verdana,Helvetica,Arial,sans-serif">
<div style="max-width:520px;margin:0 auto;padding:40px 24px">
<p style="font:12px monospace;letter-spacing:.14em;text-transform:uppercase;color:#5d6661">World Peace Goes Public</p>
<h1 style="font-weight:400;font-size:32px;line-height:1.1;margin:16px 0">${title}</h1>
<p style="font-size:16px;line-height:1.6;color:#33403b">${body}</p>
<p style="margin:28px 0"><a href="${cta.href}" style="background:#0f7a4f;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:600">${cta.label}</a></p>
<p style="font-size:12px;color:#5d6661">Or paste this link into your browser:<br>${cta.href}</p>
</div></body></html>`;
}

export async function sendVerificationEmail(user: { id: string; email: string; name: string }) {
  const link = `${await appUrl()}/verify?token=${await issueToken(user.id, "verify")}`;
  return sendEmail(
    user.email,
    "Confirm your email · World Peace Goes Public",
    layout(`Welcome, ${user.name.split(" ")[0]}.`, "Confirm your email address so the community knows you're real, and so you can recover your account.", { href: link, label: "Confirm email" }),
    `Welcome to World Peace Goes Public. Confirm your email: ${link}`,
  );
}

export async function sendResetEmail(user: { id: string; email: string }) {
  const link = `${await appUrl()}/reset?token=${await issueToken(user.id, "reset")}`;
  return sendEmail(
    user.email,
    "Reset your password · World Peace Goes Public",
    layout("Reset your password", "Someone (hopefully you) asked to reset the password for this account. The link is valid for one hour. If it wasn't you, ignore this email.", { href: link, label: "Choose a new password" }),
    `Reset your password (valid 1 hour): ${link}`,
  );
}

export async function sendInvitationEmail(input: { email: string; name: string | null; inviterName: string; note: string | null; link: string }) {
  const hello = input.name ? `Hi ${input.name.split(" ")[0]},` : "Hi,";
  const note = input.note ? `<br><br>“${escapeHtml(input.note)}”` : "";
  return sendEmail(
    input.email,
    `${input.inviterName} invites you · World Peace Goes Public`,
    layout(
      "You're invited.",
      `${hello} ${escapeHtml(input.inviterName)} invites you to World Peace Goes Public: people, knowledge and technology coming together to build peace. Join to share a theme, your expertise, or to hack along.${note}`,
      { href: input.link, label: "Accept the invitation" },
    ),
    `${input.inviterName} invites you to World Peace Goes Public. Accept: ${input.link}`,
  );
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
