import { boolean, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_shared";
import { users } from "./people";

export type VenueStatus = "candidate" | "contacted" | "visiting" | "negotiating" | "confirmed" | "rejected";

export const venues = pgTable("venues", {
  id: id(),
  name: text("name").notNull(),
  city: text("city").notNull(),
  address: text("address"),
  description: text("description"),
  capacity: integer("capacity"),
  status: text("status").$type<VenueStatus>().notNull().default("candidate"),
  isPreferred: boolean("is_preferred").notNull().default(false),
  /** Estimated cost in whole euros, if known. */
  costEstimate: integer("cost_estimate"),
  pros: text("pros"),
  cons: text("cons"),
  website: text("website"),
  ownerId: uuid("owner_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export type RequirementCategory = "venue" | "production" | "av_tech" | "catering" | "accessibility" | "safety" | "travel" | "communication";
export type RequirementStatus = "open" | "in_progress" | "arranged" | "not_needed";

/** Practical production checklist. */
export const requirements = pgTable("requirements", {
  id: id(),
  category: text("category").$type<RequirementCategory>().notNull(),
  title: text("title").notNull(),
  notes: text("notes"),
  status: text("status").$type<RequirementStatus>().notNull().default("open"),
  ownerId: uuid("owner_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export type PartnerKind = "sponsor" | "foundation" | "knowledge" | "community" | "media" | "venue" | "government" | "technology";
export type PartnerStatus = "prospect" | "contacted" | "in_talks" | "committed" | "declined";

/** Partner pipeline. Only "committed" partners are shown publicly as partners. */
export const partners = pgTable("partners", {
  id: id(),
  name: text("name").notNull(),
  kind: text("kind").$type<PartnerKind>().notNull(),
  status: text("status").$type<PartnerStatus>().notNull().default("prospect"),
  website: text("website"),
  description: text("description"),
  /** What they could bring / have committed. */
  contribution: text("contribution"),
  notes: text("notes"),
  ownerId: uuid("owner_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export type BudgetKind = "expense" | "income";
export type BudgetStatus = "estimate" | "committed" | "paid" | "received";

/** Transparent budget. Amounts in whole euros. */
export const budgetLines = pgTable("budget_lines", {
  id: id(),
  kind: text("kind").$type<BudgetKind>().notNull(),
  category: text("category").notNull(),
  title: text("title").notNull(),
  amount: integer("amount").notNull(),
  status: text("status").$type<BudgetStatus>().notNull().default("estimate"),
  notes: text("notes"),
  partnerId: uuid("partner_id").references(() => partners.id, { onDelete: "set null" }),
  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export type ContributionKind = "money" | "in_kind" | "time" | "expertise" | "network" | "space";
export type ContributionStatus = "offered" | "accepted" | "delivered" | "declined";

/** Offers of support from people or organisations. Money is only ever pledged here, never collected. */
export const contributions = pgTable("contributions", {
  id: id(),
  kind: text("kind").$type<ContributionKind>().notNull(),
  title: text("title").notNull(),
  description: text("description"),
  /** Estimated value in whole euros, optional. */
  valueEstimate: integer("value_estimate"),
  status: text("status").$type<ContributionStatus>().notNull().default("offered"),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  partnerId: uuid("partner_id").references(() => partners.id, { onDelete: "set null" }),
  contributorName: text("contributor_name"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export type BountyStatus = "proposed" | "funded" | "open" | "awarded" | "withdrawn";

/** Sponsored rewards for concrete outcomes. */
export const bounties = pgTable("bounties", {
  id: id(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  criteria: text("criteria").notNull(),
  /** Whole euros. */
  amount: integer("amount").notNull(),
  kind: text("kind").$type<"bounty" | "prize">().notNull().default("bounty"),
  status: text("status").$type<BountyStatus>().notNull().default("proposed"),
  challengeId: uuid("challenge_id"),
  sponsorPartnerId: uuid("sponsor_partner_id").references(() => partners.id, { onDelete: "set null" }),
  sponsorName: text("sponsor_name"),
  winnerProjectId: uuid("winner_project_id"),
  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});
