import type {
  ChallengeResult,
  CaseResult,
  ForgeRuntime,
  LearnerModule,
} from "@/lib/eval/types";

type SetupMcpFn = () => Promise<{ tools: string[]; response: string }>;

export async function runEval(
  mod: LearnerModule,
  forge: ForgeRuntime
): Promise<ChallengeResult> {
  const setupMcpServer = mod["setupMcpServer"] as SetupMcpFn | undefined;
  const cases: CaseResult[] = [];

  if (typeof setupMcpServer !== "function") {
    return {
      cases: [
        {
          name: "export-check",
          passed: false,
          weight: 1,
          detail: "No `setupMcpServer` export.",
        },
      ],
      score: 0,
      tokensUsed: 0,
      latencyMs: 0,
      judgeFeedback: "Export `setupMcpServer`.",
    };
  }

  let quality = 0;

  try {
    const result = await setupMcpServer();
    const hasTools = Array.isArray(result.tools) && result.tools.length > 0;
    const hasResponse = typeof result.response === "string";
    const passed = hasTools && hasResponse;
    quality += passed ? 1 : 0.5;
    cases.push({
      name: "server-setup",
      passed,
      weight: 1,
      detail: passed
        ? `Server setup with ${result.tools.length} tools.`
        : "Missing tools or response.",
    });
  } catch (e) {
    cases.push({
      name: "server-setup",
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
    judgeFeedback: "MCP foundation laid. Ready for Act 4 (Agents).",
  };
}
