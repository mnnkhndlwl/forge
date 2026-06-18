import type { ChallengeResult, ForgeRuntime } from "@/lib/eval/types";

// ---------------------------------------------------------------------------
// Sandbox abstraction. The eval runner depends ONLY on this interface so the
// execution backend (local child-process for dev, E2B for prod isolation) can
// be swapped via SANDBOX_PROVIDER. Learner code must NEVER run in the Next.js
// request process — every implementation puts it behind an isolation boundary.
// ---------------------------------------------------------------------------

export interface SandboxRunInput {
  /** Learner's submitted source (TypeScript). */
  learnerCode: string;
  /** Hidden eval harness source (TypeScript). Server-only. */
  evalSource: string;
  /** Wall-clock kill switch for the whole run. */
  timeoutMs: number;
  /**
   * The metered runtime. Lives on the trusted side; the sandbox calls back into
   * it for every llm() invocation so tokens are counted centrally and the API
   * key never enters the sandbox.
   */
  forge: ForgeRuntime;
}

export interface SandboxRunOutput {
  /** The harness's ChallengeResult (tokensUsed filled in by the runner). */
  result: ChallengeResult;
  /** Anything the learner/harness logged via forge.log. */
  logs: string[];
}

export interface Sandbox {
  readonly name: string;
  run(input: SandboxRunInput): Promise<SandboxRunOutput>;
}

export class SandboxError extends Error {
  constructor(
    message: string,
    public readonly kind:
      | "compile"
      | "timeout"
      | "runtime"
      | "protocol" = "runtime"
  ) {
    super(message);
    this.name = "SandboxError";
  }
}
