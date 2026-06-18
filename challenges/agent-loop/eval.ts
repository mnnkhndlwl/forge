import type {
  ChallengeResult,
  CaseResult,
  ForgeRuntime,
  LearnerModule,
} from "@/lib/eval/types";

type SolveFn = (problem: string) => Promise<string>;

export async function runEval(
  mod: LearnerModule,
  forge: ForgeRuntime
): Promise<ChallengeResult> {
  const solve = mod["solve"] as SolveFn | undefined;
  const cases: CaseResult[] = [];

  if (typeof solve !== "function") {
    return {
      cases: [{ name: "export-check", passed: false, weight: 1, detail: "No solve export." }],
      score: 0,
      tokensUsed: 0,
      latencyMs: 0,
      judgeFeedback: "Export solve().",
    };
  }

  let quality = 0;

  try {
    const result = await solve("What is 2 + 2?");
    const passed = /4/.test(result);
    quality += passed ? 1 : 0;
    cases.push({
      name: "simple-math",
      passed,
      weight: 1,
      detail: passed ? "Solved simple problem." : "Did not solve.",
    });
  } catch (e) {
    cases.push({
      name: "simple-math",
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
    judgeFeedback: "ReAct loop foundation. Next: Claw coding agent.",
  };
}
