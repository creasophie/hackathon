import { jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_shared";
import { users } from "./people";
import { groups } from "./organise";
import { themes } from "./programme";
import type { MethodStage } from "../../lib/taxonomy";

export type Insights = { insights: string[]; challenges: string[]; opportunities: string[]; questions: string[] };

/**
 * The Lab: a group conversation and what grows out of it. A group records its talk,
 * adds the transcript, gets (or writes) a structured summary and several possible
 * directions, then chooses what to develop. AI suggests; people decide.
 */
export const conversations = pgTable("conversations", {
  id: id(),
  title: text("title").notNull(),
  groupId: uuid("group_id").references(() => groups.id, { onDelete: "set null" }),
  themeId: uuid("theme_id").references(() => themes.id, { onDelete: "set null" }),
  stage: text("stage").$type<MethodStage>().notNull().default("experiment"),
  /** What the group wants to achieve: given to the AI as context. */
  objectives: text("objectives"),
  transcript: text("transcript").notNull().default(""),
  /** typed | file | engine:<name> */
  transcriptSource: text("transcript_source"),
  /** Reserved for recorded audio once a storage + transcription engine is connected. */
  audioUrl: text("audio_url"),
  summary: text("summary"),
  insights: jsonb("insights").$type<Insights>(),
  /** ai:<model> | manual. Participants can always correct an AI summary, which turns it "manual". */
  summarySource: text("summary_source"),
  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** suggested → shortlisted → selected, or rejected. Only people move a direction; the AI only suggests. */
export type DirectionStatus = "suggested" | "shortlisted" | "selected" | "rejected";

/** A possible direction (proposal) coming out of a conversation. */
export const directions = pgTable("directions", {
  id: id(),
  conversationId: uuid("conversation_id")
    .notNull()
    .references(() => conversations.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  /** Why this could work / how it builds on the conversation. */
  rationale: text("rationale"),
  source: text("source").$type<"ai" | "human">().notNull().default("human"),
  model: text("model"),
  status: text("status").$type<DirectionStatus>().notNull().default("suggested"),
  /** Set when the direction is developed into a result (results.ts). */
  projectId: uuid("project_id"),
  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});
