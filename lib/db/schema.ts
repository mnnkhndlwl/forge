import {
  pgTable,
  text,
  integer,
  timestamp,
  jsonb,
  pgEnum,
  uniqueIndex,
  serial,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import type { AttemptResultJson } from "@/lib/eval/types";

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
export const nodeKind = pgEnum("node_kind", ["lesson", "challenge"]);
export const attemptStatus = pgEnum("attempt_status", [
  "running",
  "passed",
  "failed",
  "error",
]);
export const progressStatus = pgEnum("progress_status", [
  "locked",
  "unlocked",
  "passed",
]);

// ---------------------------------------------------------------------------
// users
// ---------------------------------------------------------------------------
export const users = pgTable("users", {
  id: text("id").primaryKey(), // cuid/uuid string
  githubId: text("github_id").unique(),
  name: text("name"),
  avatarUrl: text("avatar_url"),
  email: text("email"),
  xp: integer("xp").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ---------------------------------------------------------------------------
// acts
// ---------------------------------------------------------------------------
export const acts = pgTable("acts", {
  id: text("id").primaryKey(),
  order: integer("order").notNull(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  summary: text("summary").notNull().default(""),
});

// ---------------------------------------------------------------------------
// nodes — the skill tree. prereqNodeId points at the node that unlocks this one.
// ---------------------------------------------------------------------------
export const nodes = pgTable("nodes", {
  id: text("id").primaryKey(),
  actId: text("act_id")
    .notNull()
    .references(() => acts.id, { onDelete: "cascade" }),
  order: integer("order").notNull(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  kind: nodeKind("kind").notNull(),
  // self-reference; nullable for the first node of an act.
  prereqNodeId: text("prereq_node_id"),
});

// ---------------------------------------------------------------------------
// challenges — one per challenge node (unique nodeId). Paths point at on-disk
// challenge content under challenges/<id>/.
// ---------------------------------------------------------------------------
export const challenges = pgTable("challenges", {
  id: text("id").primaryKey(),
  nodeId: text("node_id")
    .notNull()
    .unique()
    .references(() => nodes.id, { onDelete: "cascade" }),
  briefPath: text("brief_path").notNull(),
  scaffoldPath: text("scaffold_path").notNull(),
  evalPath: text("eval_path").notNull(),
  budgetMaxTokens: integer("budget_max_tokens").notNull(),
  budgetMaxLatencyMs: integer("budget_max_latency_ms").notNull(),
  passBar: integer("pass_bar").notNull(),
});

// ---------------------------------------------------------------------------
// attempts
// ---------------------------------------------------------------------------
export const attempts = pgTable("attempts", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  challengeId: text("challenge_id")
    .notNull()
    .references(() => challenges.id, { onDelete: "cascade" }),
  submittedCode: text("submitted_code").notNull(),
  status: attemptStatus("status").notNull().default("running"),
  score: integer("score"),
  tokensUsed: integer("tokens_used"),
  latencyMs: integer("latency_ms"),
  resultJson: jsonb("result_json").$type<AttemptResultJson | null>(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ---------------------------------------------------------------------------
// progress — one row per (user, node).
// ---------------------------------------------------------------------------
export const progress = pgTable(
  "progress",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    nodeId: text("node_id")
      .notNull()
      .references(() => nodes.id, { onDelete: "cascade" }),
    status: progressStatus("status").notNull().default("locked"),
  },
  (t) => ({
    userNodeUnique: uniqueIndex("progress_user_node_unique").on(
      t.userId,
      t.nodeId
    ),
  })
);

// ---------------------------------------------------------------------------
// relations (typed query helpers)
// ---------------------------------------------------------------------------
export const actsRelations = relations(acts, ({ many }) => ({
  nodes: many(nodes),
}));

export const nodesRelations = relations(nodes, ({ one }) => ({
  act: one(acts, { fields: [nodes.actId], references: [acts.id] }),
  challenge: one(challenges),
}));

export const challengesRelations = relations(challenges, ({ one }) => ({
  node: one(nodes, { fields: [challenges.nodeId], references: [nodes.id] }),
}));

export type User = typeof users.$inferSelect;
export type Act = typeof acts.$inferSelect;
export type Node = typeof nodes.$inferSelect;
export type Challenge = typeof challenges.$inferSelect;
export type Attempt = typeof attempts.$inferSelect;
export type Progress = typeof progress.$inferSelect;
