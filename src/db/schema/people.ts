import { boolean, index, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_shared";

/** Platform-wide permission level. Stewards can move items through formal states (decide, schedule, confirm). */
export type PlatformRole = "member" | "steward" | "admin";

/** How someone wants to take part. A person can hold several. */
export const PARTICIPATION_ROLES = [
  "participant",
  "expert",
  "speaker",
  "organiser",
  "partner",
  "supporter",
  "volunteer",
  "artist",
] as const;
export type ParticipationRole = (typeof PARTICIPATION_ROLES)[number];

export const DISCIPLINES = [
  "AI & machine learning",
  "Software engineering",
  "Blockchain & web3",
  "Design & UX",
  "Data & research",
  "Economics & finance",
  "Peacebuilding & mediation",
  "Policy & law",
  "Art & culture",
  "Media & storytelling",
  "Event production",
  "Community & facilitation",
  "Robotics & hardware",
  "Biotech & health",
  "Education",
  "Fundraising & partnerships",
] as const;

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
    availability: text("availability"),
    links: jsonb("links").$type<{ label: string; url: string }[]>().notNull().default([]),
    /** Seed used for the generative avatar. */
    avatarSeed: text("avatar_seed").notNull(),
    isPublic: boolean("is_public").notNull().default(true),
    lookingForTeam: boolean("looking_for_team").notNull().default(false),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email), uniqueIndex("users_handle_idx").on(t.handle)],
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
