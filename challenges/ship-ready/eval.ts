import type {
  ChallengeResult,
  CaseResult,
  ForgeRuntime,
  LearnerModule,
} from "@/lib/eval/types";

type InstrumentAgentFn = (
  agent: (prompt: string) => Promise<string>
) => Promise<(prompt: string) => Promise<string>>;

export async function runEval(
  mod: LearnerModule,
  forge: ForgeRuntime
): Promise<ChallengeResult> {
  const instrumentAgent = mod["instrumentAgent"] as InstrumentAgentFn | undefined;
  const cases: CaseResult[] = [];

  if (typeof instrumentAgent !== "function") {
    return {
      cases: [{ name: "export-check", passed: false, weight: 1, detail: "No instrumentAgent export." }],
      score: 0,
      tokensUsed: 0,
      latencyMs: 0,
      judgeFeedback: "Export instrumentAgent().",
    };
  }

  let quality = 0;

  try {
    const dummyAgent = async (p: string) => `Response to: ${p}`;
    const wrapped = await instrumentAgent(dummyAgent);
    const result = await wrapped("test");
    const passed = typeof result === "string" && result.length > 0;
    quality += passed ? 1 : 0;
    cases.push({
      name: "instrumentation",
      passed,
      weight: 1,
      detail: passed ? "Agent wrapped and callable." : "Wrapping failed.",
    });
  } catch (e) {
    cases.push({
      name: "instrumentation",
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
    judgeFeedback: "🎓 All acts complete. You're job-ready for AI engineering.",
  };
}
