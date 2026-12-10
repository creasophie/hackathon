import { index, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_shared";
import { users } from "./people";

/**
 * Polymorphic targets for comments and upvotes. Use these exact strings so
 * shared components (Discussion, UpvoteButton) work across every module.
 */
export const TARGET_TYPES = [
  "proposal",
  "idea",
  "task",
  "challenge",
  "theme",
  "session",
  "speaker",
  "project",
  "document",
  "group",
  "venue",
  "partner",
  "bounty",
  "milestone",
  "conversation",
  "direction",
  // A fixed page section, e.g. targetId "programme-format".
  "page",
] as const;
export type TargetType = (typeof TARGET_TYPES)[number];

export const comments = pgTable(
  "comments",
  {
    id: id(),
    targetType: text("target_type").$type<TargetType>().notNull(),
    targetId: text("target_id").notNull(),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id"),
    body: text("body").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("comments_target_idx").on(t.targetType, t.targetId)],
);

export const upvotes = pgTable(
  "upvotes",
  {
    targetType: text("target_type").$type<TargetType>().notNull(),
    targetId: text("target_id").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.targetType, t.targetId, t.userId] })],
);
