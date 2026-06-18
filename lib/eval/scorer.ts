import type { ChallengeResult, CaseResult } from "./types";

// ---------------------------------------------------------------------------
// Scoring + the budget gate. Pure functions — no I/O — so they're unit-tested
// in isolation. This is correctness-critical: it decides pass/fail and is where
// "correct but over budget" must still FAIL.
// ---------------------------------------------------------------------------

export interface Budget {
  maxTokens: number;
  maxLatencyMs: number;
}

export type AttemptStatus = "passed" | "failed";

export interface Grade {
  status: AttemptStatus;
  score: number;
  tokensUsed: number;
  latencyMs: number;
  overBudgetTokens: boolean;
  overBudgetLatency: boolean;
  metBar: boolean;
  /** human-readable reasons, ordered most-important first */
  reasons: string[];
}

/**
 * Weighted aggregation of case quality into a 0-100 score.
 * `quality` is 0..1 per case (the harness computes partial credit); a plain
 * boolean pass maps to 1/0. Mirrors the formula the harness uses internally.
 */
export function aggregateScore(
  outcomes: { weight: number; quality: number }[]
): number {
  const totalWeight = outcomes.reduce((a, c) => a + c.weight, 0);
  if (totalWeight === 0) return 0;
  const earned = outcomes.reduce(
    (a, c) => a + c.weight * clamp01(c.quality),
    0
  );
  return Math.round((earned / totalWeight) * 100);
}

/** Convenience: aggregate directly from boolean CaseResults. */
export function aggregateFromCases(cases: CaseResult[]): number {
  return aggregateScore(
    cases.map((c) => ({ weight: c.weight, quality: c.passed ? 1 : 0 }))
  );
}

/**
 * The budget gate. An attempt PASSES only if it clears the pass bar AND is
 * within both the token and latency budgets. Over budget => fail, even at a
 * perfect functional score.
 */
export function gradeAttempt(
  result: Pick<ChallengeResult, "score" | "tokensUsed" | "latencyMs">,
  budget: Budget,
  passBar: number
): Grade {
  const metBar = result.score >= passBar;
  const overBudgetTokens = result.tokensUsed > budget.maxTokens;
  const overBudgetLatency = result.latencyMs > budget.maxLatencyMs;

  const status: AttemptStatus =
    metBar && !overBudgetTokens && !overBudgetLatency ? "passed" : "failed";

  const reasons: string[] = [];
  if (!metBar) {
    reasons.push(
      `Score ${result.score}/100 is below the ${passBar} pass bar.`
    );
  }
  if (overBudgetTokens) {
    reasons.push(
      `Over token budget: ${result.tokensUsed}/${budget.maxTokens} tokens.`
    );
  }
  if (overBudgetLatency) {
    reasons.push(
      `Over latency budget: ${Math.round(result.latencyMs)}/${budget.maxLatencyMs} ms.`
    );
  }
  if (status === "passed") {
    reasons.push(
      `Passed: ${result.score}/100, ${result.tokensUsed}/${budget.maxTokens} tokens, ${Math.round(result.latencyMs)}/${budget.maxLatencyMs} ms.`
    );
  }

  return {
    status,
    score: result.score,
    tokensUsed: result.tokensUsed,
    latencyMs: result.latencyMs,
    overBudgetTokens,
    overBudgetLatency,
    metBar,
    reasons,
  };
}

function clamp01(n: number): number {
  if (Number.isNaN(n)) return 0;
  return Math.min(1, Math.max(0, n));
}
