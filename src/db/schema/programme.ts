import { boolean, integer, jsonb, pgTable, primaryKey, text, uuid, type AnyPgColumn } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_shared";
import { users } from "./people";
import type { MethodStage } from "../../lib/taxonomy";

/** proposed = submitted by the community, waiting for review; adopted = selected for the hackathon; archived = parked. */
export type ThemeStatus = "proposed" | "adopted" | "archived";

/**
 * Themes, subthemes and challenges. Any invited member can submit one in a sentence or two;
 * organisers review, group it under a theme (`parentId`) and adopt or park it.
 */
export const themes = pgTable("themes", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  /** Optional one-liner; community submissions often only have a description. */
  tagline: text("tagline"),
  description: text("description").notNull(),
  /** Set when an organiser groups this under a broader theme (it becomes a subtheme/challenge). */
  parentId: uuid("parent_id").references((): AnyPgColumn => themes.id, { onDelete: "set null" }),
  /** One of DISCIPLINES, optional. */
  discipline: text("discipline"),
  /** What the submitter could bring, or which expertise the theme needs. */
  expertise: text("expertise"),
  /** Visible note from the organisers after review. */
  curatorNote: text("curator_note"),
  /** Slug of an artwork from src/content/artworks.ts */
  artwork: text("artwork"),
  status: text("status").$type<ThemeStatus>().notNull().default("proposed"),
  sortOrder: integer("sort_order").notNull().default(0),
  proposedById: uuid("proposed_by_id").references(() => users.id, { onDelete: "set null" }),
  /** The submitter chose to have their name shown with this idea (still hidden if their profile shows expertise only). */
  creditName: boolean("credit_name").notNull().default(false),
  createdAt: createdAt(),
});

export type ChallengeStatus = "draft" | "open" | "in_progress" | "closed";

export const challenges = pgTable("challenges", {
  id: id(),
  slug: text("slug").notNull().unique(),
  themeId: uuid("theme_id").references(() => themes.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  /** The concrete "How might we…" question. */
  question: text("question").notNull(),
  description: text("description").notNull(),
  context: text("context"),
  /** Organisation or person who brings the question. */
  ownerName: text("owner_name"),
  ownerId: uuid("owner_id").references(() => users.id, { onDelete: "set null" }),
  /** Plain uuid of a partner (resources.ts) sponsoring this challenge. */
  sponsorPartnerId: uuid("sponsor_partner_id"),
  skillsNeeded: jsonb("skills_needed").$type<string[]>().notNull().default([]),
  status: text("status").$type<ChallengeStatus>().notNull().default("draft"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export type SpeakerStatus = "suggested" | "contacted" | "confirmed" | "declined";

/** Experts and speakers: suggested by the community, contacted & confirmed by stewards. */
export const speakers = pgTable("speakers", {
  id: id(),
  name: text("name").notNull(),
  affiliation: text("affiliation"),
  expertise: text("expertise").notNull(),
  why: text("why"),
  link: text("link"),
  status: text("status").$type<SpeakerStatus>().notNull().default("suggested"),
  /** The ~3 minute opening introduction this expert could give. */
  talkTitle: text("talk_title"),
  /** Context and knowledge the expert shares with groups. */
  context: text("context"),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  suggestedById: uuid("suggested_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

/** Experts linked to the themes and subthemes they introduce or advise on. */
export const themeSpeakers = pgTable(
  "theme_speakers",
  {
    themeId: uuid("theme_id")
      .notNull()
      .references(() => themes.id, { onDelete: "cascade" }),
    speakerId: uuid("speaker_id")
      .notNull()
      .references(() => speakers.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.themeId, t.speakerId] })],
);

export type SessionKind = "keynote" | "talk" | "workshop" | "hacking" | "demo" | "panel" | "social" | "ceremony";
export type SessionStatus = "proposed" | "accepted" | "scheduled" | "declined";

/** Programme items, co-created: anyone proposes, stewards schedule. Day is 1-based relative to the (undecided) event date. */
export const programmeSessions = pgTable("programme_sessions", {
  id: id(),
  title: text("title").notNull(),
  kind: text("kind").$type<SessionKind>().notNull().default("talk"),
  description: text("description").notNull(),
  day: integer("day"),
  startTime: text("start_time"), // "HH:MM"
  endTime: text("end_time"),
  room: text("room"),
  status: text("status").$type<SessionStatus>().notNull().default("proposed"),
  hostName: text("host_name"),
  hostId: uuid("host_id").references(() => users.id, { onDelete: "set null" }),
  speakerId: uuid("speaker_id").references(() => speakers.id, { onDelete: "set null" }),
  /** collect | experiment | realize: where the session sits in the method. */
  stage: text("stage").$type<MethodStage>(),
  themeId: uuid("theme_id").references(() => themes.id, { onDelete: "set null" }),
  proposedById: uuid("proposed_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});
