import type {
  ChallengeResult,
  CaseResult,
  ForgeRuntime,
  LearnerModule,
} from "@/lib/eval/types";

type EmbedFn = (
  text: string,
  docs: string[]
) => Promise<{ docIndex: number; similarity: number }>;

export async function runEval(
  mod: LearnerModule,
  forge: ForgeRuntime
): Promise<ChallengeResult> {
  const embed = mod["embed"] as EmbedFn | undefined;
  const cases: CaseResult[] = [];

  if (typeof embed !== "function") {
    return {
      cases: [
        {
          name: "export-check",
          passed: false,
          weight: 1,
          detail: "Module does not export a function named `embed`.",
        },
      ],
      score: 0,
      tokensUsed: 0,
      latencyMs: 0,
      judgeFeedback: "No `embed` export found.",
    };
  }

  const fnStart = Date.now();
  let quality = 0;

  // Test 1: Exact match
  try {
    const result = await embed("hello world", [
      "goodbye",
      "hello world",
      "foo bar",
    ]);
    const passed = result.docIndex === 1; // second doc matches exactly
    quality += passed ? 1 : 0.5;
    cases.push({
      name: "exact-match",
      passed,
      weight: 1,
      detail: passed
        ? "Found the exact match."
        : `Expected docIndex=1, got ${result.docIndex}`,
    });
  } catch (err) {
    cases.push({
      name: "exact-match",
      passed: false,
      weight: 1,
      detail: `Error: ${(err as Error).message}`,
    });
  }

  // Test 2: Semantic match (paraphrased)
  try {
    const result = await embed("a feline animal", [
      "car",
      "cat",
      "dog",
      "dog is man's best friend",
    ]);
    const passed = result.docIndex === 1; // "cat" is semantically closest to "feline"
    quality += passed ? 1 : 0.3; // partial credit if close
    cases.push({
      name: "semantic-match",
      passed,
      weight: 1,
      detail: passed
        ? "Semantic match found."
        : `Expected docIndex=1 (cat), got ${result.docIndex}`,
    });
  } catch (err) {
    cases.push({
      name: "semantic-match",
      passed: false,
      weight: 1,
      detail: `Error: ${(err as Error).message}`,
    });
  }

  // Test 3: Short docs (edge case)
  try {
    const result = await embed("cat", ["a", "b", "c"]);
    const passed = result.docIndex >= 0 && result.docIndex <= 2;
    quality += passed ? 0.5 : 0;
    cases.push({
      name: "short-docs",
      passed,
      weight: 1,
      detail: passed ? "Handled short docs." : "Failed on edge case.",
    });
  } catch (err) {
    cases.push({
      name: "short-docs",
      passed: false,
      weight: 1,
      detail: `Error: ${(err as Error).message}`,
    });
  }

  const latencyMs = Date.now() - fnStart;
  const score = Math.round((quality / 3) * 100);

  return {
    cases,
    score,
    tokensUsed: 0,
    latencyMs,
    judgeFeedback:
      score >= 75
        ? "Good embedding logic. Optimize token usage next."
        : "Check cosine similarity computation and doc matching.",
  };
}
