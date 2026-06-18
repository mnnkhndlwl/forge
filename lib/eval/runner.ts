import { loadChallenge, loadEvalSource } from "@/lib/challenges/loader";
import { getSandbox, SandboxError } from "@/lib/sandbox";
import { MeteredLLM, anthropicTransport, type Transport } from "@/lib/llm/client";
import { devHeuristicTransport } from "@/lib/llm/dev-transport";
import { gradeAttempt, type Grade } from "./scorer";
import type { ChallengeResult } from "./types";

/**
 * Pick the model transport: a real Anthropic key always wins; otherwise (dev
 * only) fall back to the offline heuristic so the loop runs without keys.
 */
export function defaultTransport(): { transport: Transport; mocked: boolean } {
  if (process.env.ANTHROPIC_API_KEY) {
    return { transport: anthropicTransport, mocked: false };
  }
  if (process.env.NODE_ENV !== "production") {
    return { transport: devHeuristicTransport, mocked: true };
  }
  // prod with no key: surface a clear error via the runner's catch path.
  return {
    transport: () => {
      throw new Error("ANTHROPIC_API_KEY is not set.");
    },
    mocked: false,
  };
}

// ---------------------------------------------------------------------------
// The eval runner: load challenge -> meter -> sandbox -> grade. This is the
// orchestration the API route calls. Pure-ish: the only ambient I/O is reading
// challenge files; the LLM transport is injectable for tests.
// ---------------------------------------------------------------------------

export interface RunOutcome {
  result: ChallengeResult; // includes the true tokensUsed (learner + judge)
  grade: Grade;
  logs: string[];
  sandbox: string;
  /** true when the offline dev heuristic stood in for the real model. */
  mocked: boolean;
  error?: { kind: string; message: string };
}

export interface RunOptions {
  /** Override the model transport (tests). Defaults to the real Anthropic API. */
  transport?: Transport;
}

export async function runChallenge(
  challengeId: string,
  learnerCode: string,
  opts: RunOptions = {}
): Promise<RunOutcome> {
  const { spec } = await loadChallenge(challengeId);
  const evalSource = await loadEvalSource(challengeId);

  const picked = opts.transport
    ? { transport: opts.transport, mocked: false }
    : defaultTransport();

  // hard ceiling well above budget so a runaway loop is bounded but a normal
  // over-budget submission still produces a measurable overage.
  const meter = new MeteredLLM({
    transport: picked.transport,
    hardCapTokens: spec.budget.maxTokens * 6,
    defaultMaxTokens: 512,
  });

  const sandbox = await getSandbox();

  try {
    const { result, logs } = await sandbox.run({
      learnerCode,
      evalSource,
      timeoutMs: spec.budget.maxLatencyMs + 7000, // wall-clock guard > latency budget
      forge: meter.toForge(),
    });

    // The runner is the source of truth for tokensUsed (meter is the chokepoint).
    const finalResult: ChallengeResult = {
      ...result,
      tokensUsed: meter.tokensUsed,
    };

    const grade = gradeAttempt(
      finalResult,
      spec.budget,
      spec.passBar
    );

    return {
      result: finalResult,
      grade,
      logs,
      sandbox: sandbox.name,
      mocked: picked.mocked,
    };
  } catch (err) {
    const kind = err instanceof SandboxError ? err.kind : "runtime";
    const message = (err as Error).message;

    // Build a zero-score result so the UI always has something coherent.
    const result: ChallengeResult = {
      cases: [
        {
          name: "execution",
          passed: false,
          weight: 1,
          detail: message,
        },
      ],
      score: 0,
      tokensUsed: meter.tokensUsed,
      latencyMs: 0,
      judgeFeedback:
        kind === "timeout"
          ? "Your code timed out. Reduce work / tighten the loop."
          : kind === "compile"
            ? "Your code didn't compile. Check the error detail."
            : "Your code errored before producing a result.",
    };
    const grade = gradeAttempt(result, spec.budget, spec.passBar);
    return {
      result,
      grade,
      logs: [],
      sandbox: sandbox.name,
      mocked: picked.mocked,
      error: { kind, message },
    };
  }
}
