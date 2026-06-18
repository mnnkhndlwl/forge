import { loadChallenge, loadEvalSource } from "@/lib/challenges/loader";
import { getSandbox, SandboxError } from "@/lib/sandbox";
import { MeteredLLM, anthropicTransport, type Transport } from "@/lib/llm/client";
import { gradeAttempt, type Grade } from "./scorer";
import type { ChallengeResult } from "./types";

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

  // hard ceiling well above budget so a runaway loop is bounded but a normal
  // over-budget submission still produces a measurable overage.
  const meter = new MeteredLLM({
    transport: opts.transport ?? anthropicTransport,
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

    return { result: finalResult, grade, logs, sandbox: sandbox.name };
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
      error: { kind, message },
    };
  }
}
