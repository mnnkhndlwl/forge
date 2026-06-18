import { z } from "zod";

// ---------------------------------------------------------------------------
// ChallengeResult — the structured contract returned by every eval harness.
// Validated with zod because it crosses the sandbox boundary (untrusted).
// ---------------------------------------------------------------------------

export const caseResultSchema = z.object({
  name: z.string(),
  passed: z.boolean(),
  weight: z.number().min(0),
  detail: z.string(),
});

export const challengeResultSchema = z.object({
  cases: z.array(caseResultSchema),
  score: z.number().min(0).max(100),
  tokensUsed: z.number().min(0),
  latencyMs: z.number().min(0),
  judgeFeedback: z.string(),
});

export type CaseResult = z.infer<typeof caseResultSchema>;
export type ChallengeResult = z.infer<typeof challengeResultSchema>;

// What we persist in attempts.resultJson and hand to the UI. Self-contained
// (no imports from scorer) to keep this module dependency-free.
export interface AttemptResultJson {
  result: ChallengeResult;
  grade: {
    status: "passed" | "failed";
    reasons: string[];
    overBudgetTokens: boolean;
    overBudgetLatency: boolean;
    metBar: boolean;
  };
  budget: { maxTokens: number; maxLatencyMs: number };
  passBar: number;
  /** true when the offline dev heuristic stood in for the real model. */
  mocked: boolean;
  logs: string[];
  error?: { kind: string; message: string };
}

// ---------------------------------------------------------------------------
// The `forge` runtime injected into the sandbox. Both the learner's code and
// the eval harness call the SAME metered llm — this is the single chokepoint
// for token counting and model selection.
// ---------------------------------------------------------------------------

export interface ForgeLLMOptions {
  /** The prompt / user message. */
  prompt: string;
  /** Optional system prompt. */
  system?: string;
  /** Upper bound on output tokens for this call. */
  maxTokens?: number;
  /** Lets a harness request the stronger judge model; learner code ignores this. */
  role?: "practice" | "judge";
}

export interface ForgeLLMResult {
  text: string;
  /** input + output tokens for THIS call. */
  tokens: number;
}

export interface ForgeRuntime {
  llm(opts: ForgeLLMOptions): Promise<ForgeLLMResult>;
  log(...args: unknown[]): void;
}

// The shape the harness expects the learner module to export. The actual
// exported function name is configured per-challenge (`exportName`).
export type LearnerModule = Record<string, unknown>;

// A harness exports `runEval`.
export type RunEval = (
  mod: LearnerModule,
  forge: ForgeRuntime
) => Promise<ChallengeResult>;
