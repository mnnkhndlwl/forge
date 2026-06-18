import type {
  ChallengeResult,
  CaseResult,
  ForgeRuntime,
  LearnerModule,
} from "@/lib/eval/types";

type CoordinateAgentsFn = (task: string) => Promise<string>;

export async function runEval(
  mod: LearnerModule,
  forge: ForgeRuntime
): Promise<ChallengeResult> {
  const coordinateAgents = mod["coordinateAgents"] as CoordinateAgentsFn | undefined;
  const cases: CaseResult[] = [];

  if (typeof coordinateAgents !== "function") {
    return {
      cases: [{ name: "export-check", passed: false, weight: 1, detail: "No coordinateAgents export." }],
      score: 0,
      tokensUsed: 0,
      latencyMs: 0,
      judgeFeedback: "Export coordinateAgents().",
    };
  }

  let quality = 0;

  try {
    const result = await coordinateAgents("Research AI safety and write a brief");
    const passed = typeof result === "string" && result.length > 50;
    quality += passed ? 1 : 0;
    cases.push({
      name: "coordination",
      passed,
      weight: 1,
      detail: passed ? "Agents coordinated." : "No synthesis.",
    });
  } catch (e) {
    cases.push({
      name: "coordination",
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
    judgeFeedback: "Multi-agent working. Final challenge: Ship Ready.",
  };
}
