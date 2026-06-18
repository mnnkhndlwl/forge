import { bundleEval } from "./bundle";
import { challengeResultSchema } from "@/lib/eval/types";
import {
  type Sandbox,
  type SandboxRunInput,
  type SandboxRunOutput,
  SandboxError,
} from "./types";
import { E2B_WORKER_SOURCE } from "./e2b-worker-source";

// ---------------------------------------------------------------------------
// E2BSandbox — production isolation. Runs the bundle inside an ephemeral E2B
// sandbox with NO API key present: every forge.llm() call is emitted on stdout
// as a protocol line, answered by the trusted parent (which owns the metered
// client) over stdin. This keeps token counting + model selection on our side
// and prevents key exfiltration.
//
// NOTE: validated against e2b ^1.x. The SDK surface differs across majors; if
// you bump e2b, re-check files.write / commands.run / stdin streaming. Selected
// only when SANDBOX_PROVIDER=e2b and E2B_API_KEY is set (see ./index.ts).
// ---------------------------------------------------------------------------

const LLM_REQ = "__FORGE_LLM__";
const LLM_RES = "__FORGE_LLM_RESULT__";
const RESULT = "__FORGE_RESULT__";
const LOG = "__FORGE_LOG__";

export class E2BSandbox implements Sandbox {
  readonly name = "e2b";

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

    // Lazy import so the dev/local path never loads the SDK.
    const { Sandbox: E2B } = await import("e2b");
    const sandbox = await E2B.create({ timeoutMs: input.timeoutMs + 2000 });

    const logs: string[] = [];
    let resolveResult: (out: SandboxRunOutput) => void;
    let rejectResult: (err: Error) => void;
    const done = new Promise<SandboxRunOutput>((res, rej) => {
      resolveResult = res;
      rejectResult = rej;
    });

    try {
      await sandbox.files.write("/home/user/bundle.js", code);
      await sandbox.files.write("/home/user/worker.cjs", E2B_WORKER_SOURCE);

      const handle = await sandbox.commands.run("node /home/user/worker.cjs", {
        background: true,
        timeoutMs: input.timeoutMs,
        onStdout: (data: string) => {
          void handleLine(data);
        },
        onStderr: () => {
          /* swallow; surfaced via timeout/exit if fatal */
        },
      });

      const sendStdin = async (line: string) => {
        // e2b ^1.x: write to the running process stdin
        await sandbox.commands.sendStdin(handle.pid, line + "\n");
      };

      let buffer = "";
      async function handleLine(chunk: string) {
        buffer += chunk;
        let nl: number;
        while ((nl = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, nl);
          buffer = buffer.slice(nl + 1);
          await dispatch(line.trim());
        }
      }

      async function dispatch(line: string) {
        if (line.startsWith(LLM_REQ)) {
          const { id, opts } = JSON.parse(line.slice(LLM_REQ.length));
          try {
            const value = await input.forge.llm(opts);
            await sendStdin(LLM_RES + JSON.stringify({ id, ok: true, value }));
          } catch (err) {
            await sendStdin(
              LLM_RES +
                JSON.stringify({
                  id,
                  ok: false,
                  message: (err as Error).message,
                })
            );
          }
        } else if (line.startsWith(LOG)) {
          logs.push(line.slice(LOG.length));
        } else if (line.startsWith(RESULT)) {
          const payload = JSON.parse(line.slice(RESULT.length));
          if (payload.error) {
            rejectResult(new SandboxError(String(payload.error), "runtime"));
            return;
          }
          const parsed = challengeResultSchema.safeParse(payload.result);
          if (!parsed.success) {
            rejectResult(
              new SandboxError(
                `Invalid ChallengeResult: ${parsed.error.message}`,
                "protocol"
              )
            );
            return;
          }
          resolveResult({ result: parsed.data, logs });
        }
      }

      // kick off the bundle
      await sendStdin("__START__");
      return await done;
    } finally {
      await sandbox.kill().catch(() => {});
    }
  }
}
