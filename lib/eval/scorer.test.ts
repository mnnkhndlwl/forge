import { describe, it, expect } from "vitest";
import { aggregateScore, aggregateFromCases, gradeAttempt } from "./scorer";
import type { CaseResult } from "./types";

describe("aggregateScore (weighted aggregation)", () => {
  it("returns 0 for no outcomes", () => {
    expect(aggregateScore([])).toBe(0);
  });

  it("weights cases correctly", () => {
    // judge case (weight 2) at 0.5, plus two weight-1 perfect cases
    const score = aggregateScore([
      { weight: 1, quality: 1 },
      { weight: 1, quality: 1 },
      { weight: 2, quality: 0.5 },
    ]);
    // earned = 1 + 1 + 1 = 3, total weight = 4 => 75
    expect(score).toBe(75);
  });

  it("clamps quality to [0,1] and handles NaN", () => {
    expect(aggregateScore([{ weight: 1, quality: 5 }])).toBe(100);
    expect(aggregateScore([{ weight: 1, quality: -3 }])).toBe(0);
    expect(aggregateScore([{ weight: 1, quality: NaN }])).toBe(0);
  });

  it("aggregateFromCases maps booleans to 1/0", () => {
    const cases: CaseResult[] = [
      { name: "a", passed: true, weight: 1, detail: "" },
      { name: "b", passed: false, weight: 1, detail: "" },
      { name: "c", passed: true, weight: 2, detail: "" },
    ];
    // earned = 1 + 0 + 2 = 3, total = 4 => 75
    expect(aggregateFromCases(cases)).toBe(75);
  });
});

describe("gradeAttempt (budget gate)", () => {
  const budget = { maxTokens: 1500, maxLatencyMs: 8000 };

  it("passes when bar met and within both budgets", () => {
    const g = gradeAttempt(
      { score: 90, tokensUsed: 1200, latencyMs: 4000 },
      budget,
      80
    );
    expect(g.status).toBe("passed");
    expect(g.overBudgetTokens).toBe(false);
    expect(g.overBudgetLatency).toBe(false);
  });

  it("FAILS a perfect score that is over the token budget", () => {
    const g = gradeAttempt(
      { score: 100, tokensUsed: 1820, latencyMs: 4000 },
      budget,
      80
    );
    expect(g.status).toBe("failed");
    expect(g.overBudgetTokens).toBe(true);
    expect(g.reasons.some((r) => r.includes("1820/1500"))).toBe(true);
  });

  it("FAILS a correct answer that is over the latency budget", () => {
    const g = gradeAttempt(
      { score: 95, tokensUsed: 900, latencyMs: 9001 },
      budget,
      80
    );
    expect(g.status).toBe("failed");
    expect(g.overBudgetLatency).toBe(true);
    expect(g.reasons.some((r) => r.includes("9001/8000"))).toBe(true);
  });

  it("fails when below the pass bar even if cheap and fast", () => {
    const g = gradeAttempt(
      { score: 50, tokensUsed: 100, latencyMs: 100 },
      budget,
      80
    );
    expect(g.status).toBe("failed");
    expect(g.metBar).toBe(false);
  });

  it("treats exactly-at-budget as within budget (<=)", () => {
    const g = gradeAttempt(
      { score: 80, tokensUsed: 1500, latencyMs: 8000 },
      budget,
      80
    );
    expect(g.status).toBe("passed");
  });
});
