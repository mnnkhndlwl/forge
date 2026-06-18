import type {
  ChallengeResult,
  CaseResult,
  ForgeRuntime,
  LearnerModule,
} from "@/lib/eval/types";

type RetrieveAugmentFn = (
  question: string,
  docs: string[]
) => Promise<string>;

export async function runEval(
  mod: LearnerModule,
  forge: ForgeRuntime
): Promise<ChallengeResult> {
  const retrieveAugment = mod["retrieveAugment"] as RetrieveAugmentFn | undefined;
  const cases: CaseResult[] = [];

  if (typeof retrieveAugment !== "function") {
    return {
      cases: [
        {
          name: "export-check",
          passed: false,
          weight: 1,
          detail: "Module does not export a function named `retrieveAugment`.",
        },
      ],
      score: 0,
      tokensUsed: 0,
      latencyMs: 0,
      judgeFeedback: "No `retrieveAugment` export found.",
    };
  }

  let quality = 0;
  const fnStart = Date.now();

  // Test 1: Single doc answer
  try {
    const docs = [
      "The capital of France is Paris.",
      "The Eiffel Tower is in Paris.",
    ];
    const answer = await retrieveAugment("What is the capital of France?", docs);
    const passed = /paris/i.test(answer);
    quality += passed ? 1 : 0;
    cases.push({
      name: "single-doc",
      passed,
      weight: 1,
      detail: passed ? "Found answer in docs." : "Did not answer correctly.",
    });
  } catch (err) {
    cases.push({
      name: "single-doc",
      passed: false,
      weight: 1,
      detail: `Error: ${(err as Error).message}`,
    });
  }

  // Test 2: Multi-doc (requires combining info)
  try {
    const docs = [
      "Alice is 30 years old.",
      "Bob is 5 years younger than Alice.",
    ];
    const answer = await retrieveAugment("How old is Bob?", docs);
    const passed = /25/.test(answer);
    quality += passed ? 1 : 0.3;
    cases.push({
      name: "multi-doc",
      passed,
      weight: 1,
      detail: passed
        ? "Combined multi-doc info."
        : "Did not compute correctly.",
    });
  } catch (err) {
    cases.push({
      name: "multi-doc",
      passed: false,
      weight: 1,
      detail: `Error: ${(err as Error).message}`,
    });
  }

  // Test 3: Not found
  try {
    const docs = ["The sky is blue.", "Water is wet."];
    const answer = await retrieveAugment(
      "What is the name of Mars' largest moon?",
      docs
    );
    const passed =
      /not found|not|unknown/i.test(answer) ||
      answer.length < 20; /* vague answer */
    quality += passed ? 0.5 : 0;
    cases.push({
      name: "not-found",
      passed,
      weight: 1,
      detail: passed
        ? "Handled missing info gracefully."
        : "Should indicate info not in docs.",
    });
  } catch (err) {
    cases.push({
      name: "not-found",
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
      score >= 70
        ? "RAG working. Ready for Act 3 (Tool Use)."
        : "Debug embedding or prompt augmentation.",
  };
}
