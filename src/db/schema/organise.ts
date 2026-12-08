import { date, integer, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_shared";
import { users } from "./people";

/** A workstream is one major area of work needed to make the hackathon happen. */
export const workstreams = pgTable("workstreams", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  description: text("description"),
  /** CSS colour token name or hex used as the stream's accent. */
  accent: text("accent").notNull().default("#FF5B1F"),
  icon: text("icon"),
  sortOrder: integer("sort_order").notNull().default(0),
  leadId: uuid("lead_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

export type GroupKind = "working_group" | "hackathon_team";
export type GroupStatus = "forming" | "active" | "closed";

/** Working groups (organising) and hackathon teams (building around a challenge). */
export const groups = pgTable("groups", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  kind: text("kind").$type<GroupKind>().notNull(),
  purpose: text("purpose").notNull(),
  description: text("description"),
  status: text("status").$type<GroupStatus>().notNull().default("forming"),
  workstreamId: uuid("workstream_id").references(() => workstreams.id, { onDelete: "set null" }),
  /** Plain uuid (no FK) to avoid a circular import with programme.ts. */
  challengeId: uuid("challenge_id"),
  /** Plain uuid of the theme a hackathon group works on (programme.ts). */
  themeId: uuid("theme_id"),
  lookingFor: text("looking_for"),
  maxMembers: integer("max_members"),
  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const groupMembers = pgTable(
  "group_members",
  {
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").$type<"lead" | "member">().notNull().default("member"),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.groupId, t.userId] })],
);

export type TaskStatus = "todo" | "doing" | "review" | "done";
export type TaskPriority = "low" | "normal" | "high" | "critical";

export const tasks = pgTable("tasks", {
  id: id(),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status").$type<TaskStatus>().notNull().default("todo"),
  priority: text("priority").$type<TaskPriority>().notNull().default("normal"),
  workstreamId: uuid("workstream_id").references(() => workstreams.id, { onDelete: "set null" }),
  groupId: uuid("group_id").references(() => groups.id, { onDelete: "set null" }),
  milestoneId: uuid("milestone_id").references(() => milestones.id, { onDelete: "set null" }),
  assigneeId: uuid("assignee_id").references(() => users.id, { onDelete: "set null" }),
  dueDate: date("due_date"),
  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export type MilestoneStatus = "upcoming" | "at_risk" | "done" | "missed";

export const milestones = pgTable("milestones", {
  id: id(),
  title: text("title").notNull(),
  description: text("description"),
  dueDate: date("due_date").notNull(),
  status: text("status").$type<MilestoneStatus>().notNull().default("upcoming"),
  workstreamId: uuid("workstream_id").references(() => workstreams.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

/** Calendar of meetings, calls and working sessions in the run-up (not the hackathon programme itself). */
export const calendarEvents = pgTable("calendar_events", {
  id: id(),
  title: text("title").notNull(),
  description: text("description"),
  startsAt: text("starts_at").notNull(), // ISO datetime string
  endsAt: text("ends_at"),
  location: text("location"),
  link: text("link"),
  workstreamId: uuid("workstream_id").references(() => workstreams.id, { onDelete: "set null" }),
  groupId: uuid("group_id").references(() => groups.id, { onDelete: "set null" }),
  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

export type DocumentKind = "guide" | "minutes" | "plan" | "knowledge" | "decision_record";

/** Shared, editable documentation. Every edit stores a revision. */
export const documents = pgTable("documents", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  kind: text("kind").$type<DocumentKind>().notNull().default("knowledge"),
  body: text("body").notNull().default(""),
  workstreamId: uuid("workstream_id").references(() => workstreams.id, { onDelete: "set null" }),
  authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
  updatedById: uuid("updated_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const documentRevisions = pgTable("document_revisions", {
  id: id(),
  documentId: uuid("document_id")
    .notNull()
    .references(() => documents.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  editorId: uuid("editor_id").references(() => users.id, { onDelete: "set null" }),
  note: text("note"),
  createdAt: createdAt(),
});
