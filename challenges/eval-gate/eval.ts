import type {
  ChallengeResult,
  CaseResult,
  ForgeRuntime,
  LearnerModule,
} from "@/lib/eval/types";

type BuildEvalsFn = () => Promise<{ testCount: number; passRate: number }>;

export async function runEval(
  mod: LearnerModule,
  forge: ForgeRuntime
): Promise<ChallengeResult> {
  const buildEvals = mod["buildEvals"] as BuildEvalsFn | undefined;
  const cases: CaseResult[] = [];

  if (typeof buildEvals !== "function") {
    return {
      cases: [{ name: "export-check", passed: false, weight: 1, detail: "No buildEvals export." }],
      score: 0,
      tokensUsed: 0,
      latencyMs: 0,
      judgeFeedback: "Export buildEvals().",
    };
  }

  let quality = 0;

  try {
    const result = await buildEvals();
    const hasTests = result.testCount > 0;
    const hasRate = typeof result.passRate === "number";
    const passed = hasTests && hasRate;
    quality += passed ? 1 : 0;
    cases.push({
      name: "eval-creation",
      passed,
      weight: 1,
      detail: passed ? `Created ${result.testCount} tests.` : "Missing test data.",
    });
  } catch (e) {
    cases.push({
      name: "eval-creation",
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
    judgeFeedback: "Eval suite ready. Next: optimize costs.",
  };
}
