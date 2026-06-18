import { db, schema } from "@/lib/db/client";
import { and, asc, eq } from "drizzle-orm";

export type NodeStatus = "locked" | "unlocked" | "passed";

export interface SkillTreeNode {
  id: string;
  slug: string;
  title: string;
  kind: "lesson" | "challenge";
  order: number;
  status: NodeStatus;
  challengeId: string | null;
}

export interface SkillTreeAct {
  id: string;
  slug: string;
  title: string;
  summary: string;
  order: number;
  nodes: SkillTreeNode[];
}

/**
 * Ensure every node has a `progress` row for this user. A node starts
 * "unlocked" if it has no prereq OR its prereq is already passed; otherwise
 * "locked". Idempotent — safe to call on every dashboard load.
 */
export async function ensureProgress(userId: string): Promise<void> {
  const allNodes = await db.select().from(schema.nodes);
  const existing = await db
    .select()
    .from(schema.progress)
    .where(eq(schema.progress.userId, userId));

  const byNode = new Map(existing.map((p) => [p.nodeId, p]));
  const passedNodeIds = new Set(
    existing.filter((p) => p.status === "passed").map((p) => p.nodeId)
  );

  const toInsert = allNodes
    .filter((n) => !byNode.has(n.id))
    .map((n) => {
      const unlocked =
        n.prereqNodeId === null || passedNodeIds.has(n.prereqNodeId);
      return {
        userId,
        nodeId: n.id,
        status: (unlocked ? "unlocked" : "locked") as NodeStatus,
      };
    });

  if (toInsert.length > 0) {
    await db.insert(schema.progress).values(toInsert).onConflictDoNothing();
  }
}

/**
 * Mark a node passed and unlock any nodes gated behind it. Returns the slugs
 * of nodes that were newly unlocked (so the UI can celebrate them).
 */
export async function markNodePassed(
  userId: string,
  nodeId: string
): Promise<{ unlocked: string[] }> {
  await db
    .insert(schema.progress)
    .values({ userId, nodeId, status: "passed" })
    .onConflictDoUpdate({
      target: [schema.progress.userId, schema.progress.nodeId],
      set: { status: "passed" },
    });

  // Unlock dependents currently locked.
  const dependents = await db
    .select()
    .from(schema.nodes)
    .where(eq(schema.nodes.prereqNodeId, nodeId));

  const unlocked: string[] = [];
  for (const dep of dependents) {
    const updated = await db
      .insert(schema.progress)
      .values({ userId, nodeId: dep.id, status: "unlocked" })
      .onConflictDoUpdate({
        target: [schema.progress.userId, schema.progress.nodeId],
        set: { status: "unlocked" },
        // only bump from locked -> unlocked; never demote a passed node
        setWhere: eq(schema.progress.status, "locked"),
      })
      .returning({ status: schema.progress.status });
    if (updated[0]?.status === "unlocked") unlocked.push(dep.slug);
  }

  return { unlocked };
}

/** The act/node skill tree with this user's per-node status resolved. */
export async function getSkillTree(userId: string): Promise<SkillTreeAct[]> {
  await ensureProgress(userId);

  const acts = await db
    .select()
    .from(schema.acts)
    .orderBy(asc(schema.acts.order));

  const result: SkillTreeAct[] = [];
  for (const act of acts) {
    const nodeRows = await db
      .select({
        id: schema.nodes.id,
        slug: schema.nodes.slug,
        title: schema.nodes.title,
        kind: schema.nodes.kind,
        order: schema.nodes.order,
        status: schema.progress.status,
        challengeId: schema.challenges.id,
      })
      .from(schema.nodes)
      .leftJoin(
        schema.progress,
        and(
          eq(schema.progress.nodeId, schema.nodes.id),
          eq(schema.progress.userId, userId)
        )
      )
      .leftJoin(schema.challenges, eq(schema.challenges.nodeId, schema.nodes.id))
      .where(eq(schema.nodes.actId, act.id))
      .orderBy(asc(schema.nodes.order));

    result.push({
      id: act.id,
      slug: act.slug,
      title: act.title,
      summary: act.summary,
      order: act.order,
      nodes: nodeRows.map((n) => ({
        id: n.id,
        slug: n.slug,
        title: n.title,
        kind: n.kind,
        order: n.order,
        status: (n.status ?? "locked") as NodeStatus,
        challengeId: n.challengeId,
      })),
    });
  }
  return result;
}

/** Resolve the node id that owns a challenge (for marking passes). */
export async function nodeIdForChallenge(
  challengeId: string
): Promise<string | null> {
  const rows = await db
    .select({ nodeId: schema.challenges.nodeId })
    .from(schema.challenges)
    .where(eq(schema.challenges.id, challengeId))
    .limit(1);
  return rows[0]?.nodeId ?? null;
}

/**
 * Is the node owning this challenge unlocked (or already passed) for the user?
 * Ensures progress rows exist first so a never-visited user is handled.
 */
export async function isNodeUnlockedForChallenge(
  userId: string,
  challengeId: string
): Promise<boolean> {
  await ensureProgress(userId);
  const nodeId = await nodeIdForChallenge(challengeId);
  if (!nodeId) return false;
  const rows = await db
    .select({ status: schema.progress.status })
    .from(schema.progress)
    .where(
      and(
        eq(schema.progress.userId, userId),
        eq(schema.progress.nodeId, nodeId)
      )
    )
    .limit(1);
  const status = rows[0]?.status;
  return status === "unlocked" || status === "passed";
}
