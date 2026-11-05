import { integer, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_shared";
import { users } from "./people";

export type KeyDecisionStatus = "open" | "proposed" | "decided";

/**
 * The foundational facts of the event that are NOT yet settled
 * (date, venue, format, capacity, name, governance…). The rest of the site
 * reads these instead of hard-coding anything. They change only through
 * an accepted proposal or a steward action, with history in `activity`.
 */
export const keyDecisions = pgTable("key_decisions", {
  key: text("key").primaryKey(),
  label: text("label").notNull(),
  question: text("question").notNull(),
  /** Current working value shown across the site, e.g. "Mid-January 2027". */
  value: text("value").notNull(),
  status: text("status").$type<KeyDecisionStatus>().notNull().default("open"),
  proposalId: uuid("proposal_id"),
  sortOrder: integer("sort_order").notNull().default(0),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  updatedAt: updatedAt(),
});

export const PROPOSAL_CATEGORIES = [
  "date",
  "venue",
  "programme",
  "themes",
  "budget",
  "partners",
  "governance",
  "communication",
  "other",
] as const;
export type ProposalCategory = (typeof PROPOSAL_CATEGORIES)[number];

/** draft → discussion → voting → accepted | rejected; withdrawn at any point by the author. */
export type ProposalStatus = "draft" | "discussion" | "voting" | "accepted" | "rejected" | "withdrawn";

/** consent: passes unless a reasoned objection; majority: support > oppose; poll: decided by the attached poll. */
export type DecisionMethod = "consent" | "majority" | "poll";

export const proposals = pgTable("proposals", {
  id: id(),
  number: integer("number").generatedAlwaysAsIdentity(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  body: text("body").notNull(),
  category: text("category").$type<ProposalCategory>().notNull().default("other"),
  status: text("status").$type<ProposalStatus>().notNull().default("discussion"),
  decisionMethod: text("decision_method").$type<DecisionMethod>().notNull().default("consent"),
  /** If set, accepting this proposal writes `resolvesValue` into that key decision. */
  resolvesKey: text("resolves_key"),
  resolvesValue: text("resolves_value"),
  authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
  closesAt: timestamp("closes_at", { withTimezone: true }),
  outcome: text("outcome"),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export type Stance = "support" | "neutral" | "concern" | "object";

/** Each member's position on a proposal, with an optional reason (required for concern/object). */
export const proposalPositions = pgTable(
  "proposal_positions",
  {
    proposalId: uuid("proposal_id")
      .notNull()
      .references(() => proposals.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    stance: text("stance").$type<Stance>().notNull(),
    reason: text("reason"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.proposalId, t.userId] })],
);

export type PollKind = "single" | "multiple" | "ranked";

export const polls = pgTable("polls", {
  id: id(),
  question: text("question").notNull(),
  description: text("description"),
  kind: text("kind").$type<PollKind>().notNull().default("single"),
  proposalId: uuid("proposal_id").references(() => proposals.id, { onDelete: "cascade" }),
  status: text("status").$type<"open" | "closed">().notNull().default("open"),
  closesAt: timestamp("closes_at", { withTimezone: true }),
  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

export const pollOptions = pgTable("poll_options", {
  id: id(),
  pollId: uuid("poll_id")
    .notNull()
    .references(() => polls.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

/** For ranked polls `rank` is 1 = first choice; for single/multiple it is null. */
export const pollVotes = pgTable(
  "poll_votes",
  {
    pollId: uuid("poll_id")
      .notNull()
      .references(() => polls.id, { onDelete: "cascade" }),
    optionId: uuid("option_id")
      .notNull()
      .references(() => pollOptions.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    rank: integer("rank"),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.pollId, t.optionId, t.userId] })],
);

export type IdeaStatus = "new" | "shortlisted" | "adopted" | "parked";

/** Low-threshold idea inbox; the community prioritises via upvotes (target "idea"). */
export const ideas = pgTable("ideas", {
  id: id(),
  title: text("title").notNull(),
  body: text("body"),
  tag: text("tag").notNull().default("general"),
  status: text("status").$type<IdeaStatus>().notNull().default("new"),
  authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
  /** Set when an idea is promoted into a formal proposal. */
  proposalId: uuid("proposal_id"),
  createdAt: createdAt(),
});
