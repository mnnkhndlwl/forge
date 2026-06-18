import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db/client";
import { loadChallenge } from "@/lib/challenges/loader";
import { runChallenge } from "@/lib/eval/runner";
import { markNodePassed, nodeIdForChallenge } from "@/lib/progress";
import type { Attempt } from "@/lib/db/schema";
import type { AttemptResultJson } from "@/lib/eval/types";

const XP_ON_FIRST_PASS = 100;

export interface AttemptView {
  attempt: Attempt;
  /** nodes newly unlocked by this attempt (empty unless it just passed) */
  unlocked: string[];
  /** xp awarded by this attempt */
  xpAwarded: number;
}

/**
 * Create an attempt, run it through the sandboxed eval, persist the outcome,
 * and (on a pass) update progress + award XP. Runs synchronously — the eval
 * finishes in a few seconds — and returns the final attempt.
 *
 * DECISION: v0 runs inline rather than queue+poll. The GET endpoint still
 * exists so the client can refetch; a background queue is a later extension.
 */
export async function createAndRunAttempt(
  userId: string,
  challengeId: string,
  submittedCode: string
): Promise<AttemptView> {
  const { spec } = await loadChallenge(challengeId);
  const id = randomUUID();

  // record the running attempt up front
  await db.insert(schema.attempts).values({
    id,
    userId,
    challengeId,
    submittedCode,
    status: "running",
  });

  const outcome = await runChallenge(challengeId, submittedCode);

  const status: Attempt["status"] = outcome.error
    ? outcome.error.kind === "compile" || outcome.error.kind === "runtime"
      ? "error"
      : "failed"
    : outcome.grade.status; // 'passed' | 'failed'

  const resultJson: AttemptResultJson = {
    result: outcome.result,
    grade: {
      status: outcome.grade.status,
      reasons: outcome.grade.reasons,
      overBudgetTokens: outcome.grade.overBudgetTokens,
      overBudgetLatency: outcome.grade.overBudgetLatency,
      metBar: outcome.grade.metBar,
    },
    budget: spec.budget,
    passBar: spec.passBar,
    mocked: outcome.mocked,
    logs: outcome.logs,
    error: outcome.error,
  };

  let unlocked: string[] = [];
  let xpAwarded = 0;

  // Award XP + unlock only on a genuine pass, and only once per challenge.
  if (status === "passed") {
    const alreadyPassed = await hasPriorPass(userId, challengeId, id);
    const nodeId = await nodeIdForChallenge(challengeId);
    if (nodeId) {
      const res = await markNodePassed(userId, nodeId);
      unlocked = res.unlocked;
    }
    if (!alreadyPassed) {
      xpAwarded = XP_ON_FIRST_PASS;
      await db
        .update(schema.users)
        .set({ xp: sqlAddXp(XP_ON_FIRST_PASS) })
        .where(eq(schema.users.id, userId));
    }
  }

  const [updated] = await db
    .update(schema.attempts)
    .set({
      status,
      score: outcome.result.score,
      tokensUsed: outcome.result.tokensUsed,
      latencyMs: Math.round(outcome.result.latencyMs),
      resultJson,
    })
    .where(eq(schema.attempts.id, id))
    .returning();

  return { attempt: updated!, unlocked, xpAwarded };
}

export async function getAttempt(
  id: string,
  userId: string
): Promise<Attempt | null> {
  const rows = await db
    .select()
    .from(schema.attempts)
    .where(and(eq(schema.attempts.id, id), eq(schema.attempts.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function latestAttempt(
  userId: string,
  challengeId: string
): Promise<Attempt | null> {
  const rows = await db
    .select()
    .from(schema.attempts)
    .where(
      and(
        eq(schema.attempts.userId, userId),
        eq(schema.attempts.challengeId, challengeId)
      )
    )
    .orderBy(desc(schema.attempts.createdAt))
    .limit(1);
  return rows[0] ?? null;
}

async function hasPriorPass(
  userId: string,
  challengeId: string,
  exceptId: string
): Promise<boolean> {
  const rows = await db
    .select({ id: schema.attempts.id })
    .from(schema.attempts)
    .where(
      and(
        eq(schema.attempts.userId, userId),
        eq(schema.attempts.challengeId, challengeId),
        eq(schema.attempts.status, "passed")
      )
    );
  return rows.some((r) => r.id !== exceptId);
}

// small helper to do `xp = xp + n` without importing sql at every call site
import { sql } from "drizzle-orm";
function sqlAddXp(n: number) {
  return sql`${schema.users.xp} + ${n}`;
}
