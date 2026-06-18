import type { Sandbox } from "./types";
import { LocalSandbox } from "./local";

export type { Sandbox, SandboxRunInput, SandboxRunOutput } from "./types";
export { SandboxError } from "./types";

// ---------------------------------------------------------------------------
// Factory. SANDBOX_PROVIDER=e2b + E2B_API_KEY => real isolation; otherwise the
// local child-process sandbox. Kept lazy so the e2b SDK is only loaded when
// actually used.
// ---------------------------------------------------------------------------
export async function getSandbox(): Promise<Sandbox> {
  const provider = process.env.SANDBOX_PROVIDER ?? "local";
  if (provider === "e2b") {
    if (!process.env.E2B_API_KEY) {
      throw new Error(
        "SANDBOX_PROVIDER=e2b but E2B_API_KEY is not set. Set the key or use SANDBOX_PROVIDER=local."
      );
    }
    const { E2BSandbox } = await import("./e2b");
    return new E2BSandbox();
  }
  return new LocalSandbox();
}
