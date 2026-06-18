import type {
  ChallengeResult,
  CaseResult,
  ForgeRuntime,
  LearnerModule,
} from "@/lib/eval/types";

type Solve = (input: string) => Promise<unknown>;

export async function runEval(
  mod: LearnerModule,
  forge: ForgeRuntime
): Promise<ChallengeResult> {
  const solve = mod["solve"] as Solve | undefined;
  const cases: CaseResult[] = [];

  if (typeof solve !== "function") {
    return {
      cases: [
        {
          name: "export-check",
          passed: false,
          weight: 1,
          detail: "Module does not export a function named \`solve\`.",
        },
      ],
      score: 0,
      tokensUsed: 0,
      latencyMs: 0,
      judgeFeedback: "No \`solve\` export found.",
    };
  }

  // Simple test cases
  const testCases = [
    { name: "basic", input: "test", expected: "ok" },
    { name: "empty", input: "", expected: "empty" },
    { name: "stress", input: "x".repeat(100), expected: "long" },
  ];

  let quality = 0;
  for (const t of testCases) {
    try {
      const result = await solve(t.input);
      const passed = result !== null;
      quality += passed ? 1 : 0;
      cases.push({
        name: t.name,
        passed,
        weight: 1,
        detail: passed ? "Returned a result." : "Returned null.",
      });
    } catch (err) {
      cases.push({
        name: t.name,
        passed: false,
        weight: 1,
        detail: `Error: ${(err as Error).message}`,
      });
    }
  }

  const score = Math.round((quality / testCases.length) * 100);

  return {
    cases,
    score,
    tokensUsed: 0,
    latencyMs: 0,
    judgeFeedback: "Stub implementation. Flesh out the solve() function.",
  };
}
