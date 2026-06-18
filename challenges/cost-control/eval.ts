import type {
  ChallengeResult,
  CaseResult,
  ForgeRuntime,
  LearnerModule,
} from "@/lib/eval/types";

type OptimizeCallFn = (prompt: string, budget: number) => Promise<string>;

export async function runEval(
  mod: LearnerModule,
  forge: ForgeRuntime
): Promise<ChallengeResult> {
  const optimizeCall = mod["optimizeCall"] as OptimizeCallFn | undefined;
  const cases: CaseResult[] = [];

  if (typeof optimizeCall !== "function") {
    return {
      cases: [{ name: "export-check", passed: false, weight: 1, detail: "No optimizeCall export." }],
      score: 0,
      tokensUsed: 0,
      latencyMs: 0,
      judgeFeedback: "Export optimizeCall().",
    };
  }

  let quality = 0;

  try {
    const result = await optimizeCall("What is AI?", 100);
    const passed = typeof result === "string" && result.length > 0;
    quality += passed ? 1 : 0;
    cases.push({
      name: "basic-call",
      passed,
      weight: 1,
      detail: passed ? "Call optimized." : "No response.",
    });
  } catch (e) {
    cases.push({
      name: "basic-call",
      passed: false,
      weight: 1,
      detail: `Error: ${(e as Error).message}`,
    });
  }

  const score = Math.round(quality * 100);
  return {
    cases,
    score,
    tokensUsed: 0,
    latencyMs: 0,
    judgeFeedback: "Cost awareness built. Ready for Act 6 (Frontier).",
  };
}
