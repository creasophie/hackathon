import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq, gt, isNull, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { invitations, users } from "@/db/schema";
import type { ParticipationRole } from "@/lib/taxonomy";

export type Invitation = typeof invitations.$inferSelect;
export type InvitationState = "open" | "used" | "expired" | "revoked";

const sha = (t: string) => createHash("sha256").update(t).digest("hex");

/** Tokens are 32 random bytes; only their hash is stored. */
export async function createInvitation(input: {
  email: string | null;
  name: string | null;
  roles: ParticipationRole[];
  note: string | null;
  maxUses: number;
  days: number;
  invitedById: string;
}) {
  const token = randomBytes(32).toString("base64url");
  const [row] = await db
    .insert(invitations)
    .values({
      tokenHash: sha(token),
      email: input.email?.toLowerCase() ?? null,
      name: input.name,
      roles: input.roles,
      note: input.note,
      maxUses: input.maxUses,
      expiresAt: new Date(Date.now() + input.days * 24 * 60 * 60 * 1000),
      invitedById: input.invitedById,
    })
    .returning();
  return { token, invitation: row };
}

/** A usable invitation for this token, or null (unknown, revoked, expired or used up). */
export async function findOpenInvitation(token: string | null | undefined) {
  if (!token || token.length < 20 || token.length > 100) return null;
  const [row] = await db
    .select({ invitation: invitations, inviterName: users.name })
    .from(invitations)
    .leftJoin(users, eq(users.id, invitations.invitedById))
    .where(
      and(
        eq(invitations.tokenHash, sha(token)),
        isNull(invitations.revokedAt),
        gt(invitations.expiresAt, new Date()),
        lt(invitations.uses, invitations.maxUses),
      ),
    )
    .limit(1);
  return row ?? null;
}

/**
 * Atomically take one use of an invitation. Returns the row when it was still valid,
 * so two people racing for a single-use link cannot both get in.
 */
export async function claimInvitation(token: string) {
  const [row] = await db
    .update(invitations)
    .set({ uses: sql`${invitations.uses} + 1` })
    .where(
      and(
        eq(invitations.tokenHash, sha(token)),
        isNull(invitations.revokedAt),
        gt(invitations.expiresAt, new Date()),
        lt(invitations.uses, invitations.maxUses),
      ),
    )
    .returning();
  return (row as Invitation | undefined) ?? null;
}

/** Give a use back when registration fails after claiming. */
export async function releaseInvitation(id: string) {
  await db
    .update(invitations)
    .set({ uses: sql`greatest(${invitations.uses} - 1, 0)` })
    .where(eq(invitations.id, id));
}

export function invitationState(i: Pick<Invitation, "revokedAt" | "expiresAt" | "uses" | "maxUses">): InvitationState {
  if (i.revokedAt) return "revoked";
  if (i.uses >= i.maxUses) return "used";
  if (i.expiresAt.getTime() <= Date.now()) return "expired";
  return "open";
}

export async function listInvitations() {
  return db
    .select({ invitation: invitations, inviterName: users.name, inviterHandle: users.handle })
    .from(invitations)
    .leftJoin(users, eq(users.id, invitations.invitedById))
    .orderBy(desc(invitations.createdAt))
    .limit(200);
}

/** People who joined through invitations, newest first: shows how the network grows. */
export async function inviteeCounts() {
  const rows = await db
    .select({ inviterId: users.invitedById, n: sql<number>`count(*)::int` })
    .from(users)
    .where(sql`${users.invitedById} is not null`)
    .groupBy(users.invitedById);
  return new Map(rows.map((r) => [r.inviterId as string, r.n]));
}
