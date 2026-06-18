import type {
  ChallengeResult,
  CaseResult,
  ForgeRuntime,
  LearnerModule,
} from "@/lib/eval/types";

type ToolUseFn = (userRequest: string) => Promise<string>;

export async function runEval(
  mod: LearnerModule,
  forge: ForgeRuntime
): Promise<ChallengeResult> {
  const toolUse = mod["toolUse"] as ToolUseFn | undefined;
  const cases: CaseResult[] = [];

  if (typeof toolUse !== "function") {
    return {
      cases: [
        {
          name: "export-check",
          passed: false,
          weight: 1,
          detail: "No `toolUse` export.",
        },
      ],
      score: 0,
      tokensUsed: 0,
      latencyMs: 0,
      judgeFeedback: "Export `toolUse` function.",
    };
  }

  let quality = 0;

  try {
    const result = await toolUse("What is 10 + 5?");
    const passed = /15/.test(result);
    quality += passed ? 1 : 0;
    cases.push({
      name: "calculator",
      passed,
      weight: 1,
      detail: passed ? "Calculator tool worked." : "Did not compute.",
    });
  } catch (e) {
    cases.push({
      name: "calculator",
      passed: false,
      weight: 1,
      detail: `Error: ${(e as Error).message}`,
    });
  }

  try {
    const result = await toolUse("What is the weather in London?");
    const passed = /london|temp/i.test(result);
    quality += passed ? 1 : 0;
    cases.push({
      name: "weather",
      passed,
      weight: 1,
      detail: passed ? "Weather tool worked." : "Did not call weather.",
    });
  } catch (e) {
    cases.push({
      name: "weather",
      passed: false,
      weight: 1,
      detail: `Error: ${(e as Error).message}`,
    });
  }

  try {
    const result = await toolUse("Translate 'hello' to Spanish");
    const passed = /spanish|hello/i.test(result);
    quality += passed ? 0.5 : 0;
    cases.push({
      name: "translator",
      passed,
      weight: 1,
      detail: passed ? "Translator tool called." : "Did not translate.",
    });
  } catch (e) {
    cases.push({
      name: "translator",
      passed: false,
      weight: 1,
      detail: `Error: ${(e as Error).message}`,
    });
  }

  const score = Math.round((quality / 3) * 100);
  return {
    cases,
    score,
    tokensUsed: 0,
    latencyMs: 0,
    judgeFeedback: "Tool use working. Next: build your own MCP server.",
  };
}
