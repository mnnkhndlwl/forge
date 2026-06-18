import { fork, type ChildProcess } from "node:child_process";
import { join } from "node:path";
import { bundleEval } from "./bundle";
import { challengeResultSchema } from "@/lib/eval/types";
import {
  type Sandbox,
  type SandboxRunInput,
  type SandboxRunOutput,
  SandboxError,
} from "./types";

// ---------------------------------------------------------------------------
// LocalSandbox — DECISION: dev/default backend. Forks a child process, so
// learner code is out of the Next.js process and is wall-clock bounded, but it
// shares the host kernel (no VM-level isolation, no egress controls). Use E2B
// (SANDBOX_PROVIDER=e2b) for untrusted multi-tenant workloads.
// ---------------------------------------------------------------------------

const WORKER = join(process.cwd(), "lib/sandbox/local-worker.cjs");

export class LocalSandbox implements Sandbox {
  readonly name = "local";

  async run(input: SandboxRunInput): Promise<SandboxRunOutput> {
    let code: string;
    try {
      code = await bundleEval(input.learnerCode, input.evalSource);
    } catch (err) {
      throw new SandboxError(
        `Compile error: ${(err as Error).message}`,
        "compile"
      );
    }

    return new Promise<SandboxRunOutput>((resolve, reject) => {
      const child: ChildProcess = fork(WORKER, [], {
        // curated env: the worker deliberately never sees ANTHROPIC/E2B keys
        env: {
          NODE_ENV: process.env.NODE_ENV ?? "development",
          NODE_OPTIONS: "",
          PATH: process.env.PATH ?? "",
        } as NodeJS.ProcessEnv,
        stdio: ["ignore", "ignore", "pipe", "ipc"],
      });

      let settled = false;
      const finish = (fn: () => void) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        child.removeAllListeners();
        if (!child.killed) child.kill("SIGKILL");
        fn();
      };

      const timer = setTimeout(() => {
        finish(() =>
          reject(
            new SandboxError(
              `Run exceeded ${input.timeoutMs}ms wall-clock limit.`,
              "timeout"
            )
          )
        );
      }, input.timeoutMs);

      child.on("message", async (msg: unknown) => {
        const m = msg as Record<string, unknown>;
        if (!m || typeof m !== "object") return;

        if (m.type === "llm") {
          // proxy the metered llm call on the trusted side
          const id = m.id as number;
          try {
            const value = await input.forge.llm(
              m.opts as Parameters<typeof input.forge.llm>[0]
            );
            child.send({ type: "llm-result", id, ok: true, value });
          } catch (err) {
            child.send({
              type: "llm-result",
              id,
              ok: false,
              message: (err as Error).message,
            });
          }
          return;
        }

        if (m.type === "result") {
          const parsed = challengeResultSchema.safeParse(m.result);
          if (!parsed.success) {
            finish(() =>
              reject(
                new SandboxError(
                  `Harness returned an invalid ChallengeResult: ${parsed.error.message}`,
                  "protocol"
                )
              )
            );
            return;
          }
          const logs = Array.isArray(m.logs) ? (m.logs as string[]) : [];
          finish(() => resolve({ result: parsed.data, logs }));
          return;
        }

        if (m.type === "error") {
          finish(() =>
            reject(
              new SandboxError(
                String(m.message ?? "Unknown sandbox error"),
                "runtime"
              )
            )
          );
          return;
        }
      });

      child.on("error", (err) =>
        finish(() => reject(new SandboxError(err.message, "runtime")))
      );
      child.on("exit", (codeOut) => {
        if (!settled) {
          finish(() =>
            reject(
              new SandboxError(
                `Sandbox exited early (code ${codeOut}).`,
                "runtime"
              )
            )
          );
        }
      });

      child.send({ type: "run", code });
    });
  }
}
