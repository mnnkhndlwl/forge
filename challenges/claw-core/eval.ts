import type {
  ChallengeResult,
  CaseResult,
  ForgeRuntime,
  LearnerModule,
} from "@/lib/eval/types";

type ClawFixFn = (code: string, testOutput: string) => Promise<string>;

export async function runEval(
  mod: LearnerModule,
  forge: ForgeRuntime
): Promise<ChallengeResult> {
  const clawFix = mod["clawFix"] as ClawFixFn | undefined;
  const cases: CaseResult[] = [];

  if (typeof clawFix !== "function") {
    return {
      cases: [{ name: "export-check", passed: false, weight: 1, detail: "No clawFix export." }],
      score: 0,
      tokensUsed: 0,
      latencyMs: 0,
      judgeFeedback: "Export clawFix().",
    };
  }

  let quality = 0;

  try {
    const buggyCode = "function add(a, b) { return a - b; }";
    const testOutput = "Test failed: expected 5, got -1";
    const result = await clawFix(buggyCode, testOutput);
    const passed = /\+/.test(result); // Should suggest + instead of -
    quality += passed ? 1 : 0;
    cases.push({
      name: "simple-fix",
      passed,
      weight: 1,
      detail: passed ? "Proposed correct fix." : "Did not fix code.",
    });
  } catch (e) {
    cases.push({
      name: "simple-fix",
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
    judgeFeedback: "Claw foundation set. Ready for Act 5 (Production).",
  };
}
