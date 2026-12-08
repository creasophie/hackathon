import { jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_shared";
import { users } from "./people";
import { groups } from "./organise";

export type ProjectStage = "idea" | "prototype" | "pilot" | "continuing" | "archived";
/** What kind of result this is. The archive grows with every kind, not just winning projects. */
export type ProjectKind = "project" | "prototype" | "idea" | "presentation" | "documentation" | "initiative";

/** Projects that come out of the hackathon, and keep living after it. */
export const projects = pgTable("projects", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  tagline: text("tagline").notNull(),
  description: text("description").notNull(),
  stage: text("stage").$type<ProjectStage>().notNull().default("idea"),
  kind: text("kind").$type<ProjectKind>().notNull().default("project"),
  /** Plain uuids (no FK) to avoid circular imports: the theme, and the Lab conversation it grew from. */
  themeId: uuid("theme_id"),
  conversationId: uuid("conversation_id"),
  groupId: uuid("group_id").references(() => groups.id, { onDelete: "set null" }),
  challengeId: uuid("challenge_id"),
  repoUrl: text("repo_url"),
  demoUrl: text("demo_url"),
  lookingFor: text("looking_for"),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Progress log / documentation for a project. */
export const projectUpdates = pgTable("project_updates", {
  id: id(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});
