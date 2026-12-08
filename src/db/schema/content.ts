import { pgTable, text, uuid } from "drizzle-orm/pg-core";
import { updatedAt } from "./_shared";
import { users } from "./people";

/**
 * Short pieces of explanatory copy that organisers edit on the page itself
 * (e.g. the funding approach), so nothing has to be hard-coded or redeployed.
 */
export const siteContent = pgTable("site_content", {
  key: text("key").primaryKey(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  updatedById: uuid("updated_by_id").references(() => users.id, { onDelete: "set null" }),
  updatedAt: updatedAt(),
});
