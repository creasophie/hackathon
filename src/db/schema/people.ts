import { boolean, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_shared";

/** Platform-wide permission level. Stewards can move items through formal states (decide, schedule, confirm). */
export type PlatformRole = "member" | "steward" | "admin";

/** Roles and disciplines live in the client-safe taxonomy module (relative path: drizzle-kit has no "@/" alias). */
import type { ParticipationRole } from "../../lib/taxonomy";
export { DISCIPLINES, PARTICIPATION_ROLES, type Discipline, type ParticipationRole } from "../../lib/taxonomy";

export const users = pgTable(
  "users",
  {
    id: id(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    name: text("name").notNull(),
    handle: text("handle").notNull(),
    platformRole: text("platform_role").$type<PlatformRole>().notNull().default("member"),
    headline: text("headline"),
    bio: text("bio"),
    location: text("location"),
    organisation: text("organisation"),
    participationRoles: jsonb("participation_roles").$type<ParticipationRole[]>().notNull().default([]),
    disciplines: jsonb("disciplines").$type<string[]>().notNull().default([]),
    skills: jsonb("skills").$type<string[]>().notNull().default([]),
    interests: jsonb("interests").$type<string[]>().notNull().default([]),
    /** Free text: what this person offers to contribute (time, expertise, network, money, space…). */
    offer: text("offer"),
    motivation: text("motivation"),
    /** Answer to "Are you taking part in the hackathon on 22 January?": 'yes' | 'no' | 'maybe' | null (not asked). */
    attendingHackathon: text("attending_hackathon"),
    availability: text("availability"),
    links: jsonb("links").$type<{ label: string; url: string }[]>().notNull().default([]),
    /** Seed used for the generative avatar. */
    avatarSeed: text("avatar_seed").notNull(),
    isPublic: boolean("is_public").notNull().default(true),
    /** false: appear with expertise only, the name is replaced by "Anonymous" everywhere it would be public. */
    showName: boolean("show_name").notNull().default(true),
    /** true: ideas and proposals may be shown with this person's name. Otherwise they are shown unattributed. */
    creditIdeas: boolean("credit_ideas").notNull().default(false),
    /** When the person accepted how their information is used (the privacy page). */
    consentAt: timestamp("consent_at", { withTimezone: true }),
    lookingForTeam: boolean("looking_for_team").notNull().default(false),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    /** Who invited this person (the platform is invitation-based). Plain uuids to keep the table self-contained. */
    invitedById: uuid("invited_by_id"),
    invitationId: uuid("invitation_id"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email), uniqueIndex("users_handle_idx").on(t.handle)],
);

/**
 * Invitations. Joining the platform requires one (except for the very first account).
 * Only a SHA-256 of the token is stored, so a link can be shown once and never recovered:
 * lost links are revoked and re-issued. `email`, when set, must match the person who registers.
 */
export const invitations = pgTable(
  "invitations",
  {
    id: id(),
    tokenHash: text("token_hash").notNull(),
    email: text("email"),
    name: text("name"),
    /** Roles pre-selected on the join form. */
    roles: jsonb("roles").$type<ParticipationRole[]>().notNull().default([]),
    note: text("note"),
    maxUses: integer("max_uses").notNull().default(1),
    uses: integer("uses").notNull().default(0),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    invitedById: uuid("invited_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("invitations_token_idx").on(t.tokenHash)],
);

/**
 * Requests to join. A steward reads the request, and approving it creates an invitation for the
 * given email and sends it. What the person chose here (fields, display, credit, consent) is
 * used to prefill the account form once they accept the invitation.
 */
export const joinRequests = pgTable(
  "join_requests",
  {
    id: id(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    about: text("about"),
    disciplines: jsonb("disciplines").$type<string[]>().notNull().default([]),
    extra: text("extra"),
    showName: boolean("show_name").notNull().default(true),
    creditIdeas: boolean("credit_ideas").notNull().default(false),
    consentAt: timestamp("consent_at", { withTimezone: true }).notNull(),
    status: text("status").$type<"pending" | "approved" | "declined">().notNull().default("pending"),
    decidedById: uuid("decided_by_id").references(() => users.id, { onDelete: "set null" }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    invitationId: uuid("invitation_id"),
    createdAt: createdAt(),
  },
  (t) => [index("join_requests_status_idx").on(t.status, t.createdAt)],
);

/**
 * Generic activity log. Every meaningful mutation writes one row so the
 * platform can show a live, transparent pulse of what is happening.
 */
export const activity = pgTable(
  "activity",
  {
    id: id(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    verb: text("verb").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id"),
    summary: text("summary").notNull(),
    href: text("href"),
    createdAt: createdAt(),
  },
  (t) => [index("activity_created_idx").on(t.createdAt)],
);

/** One-time tokens for email verification and password reset. Only a SHA-256 of the token is stored. */
export const emailTokens = pgTable(
  "email_tokens",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    purpose: text("purpose").$type<"verify" | "reset">().notNull(),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("email_tokens_hash_idx").on(t.tokenHash)],
);
