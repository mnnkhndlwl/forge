import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Challenge spec loader. Reads challenges/<id>/challenge.json + brief.md +
// scaffold, validates the spec with zod. SERVER-ONLY (touches the filesystem).
// The eval harness + reference solution are deliberately NOT exposed here — the
// client only ever receives `brief` and `scaffold`.
// ---------------------------------------------------------------------------

export const challengeSpecSchema = z.object({
  id: z.string().min(1),
  actSlug: z.string().min(1),
  title: z.string().min(1),
  budget: z.object({
    maxTokens: z.number().int().positive(),
    maxLatencyMs: z.number().int().positive(),
  }),
  passBar: z.number().int().min(0).max(100),
  entry: z.string().min(1),
  exportName: z.string().min(1),
});

export type ChallengeSpec = z.infer<typeof challengeSpecSchema>;

export interface LoadedChallenge {
  spec: ChallengeSpec;
  brief: string;
  /** scaffold entry file contents (what Monaco loads) */
  scaffold: string;
  /** absolute path to the challenge dir (server-side use only) */
  dir: string;
}

const CHALLENGES_ROOT = join(process.cwd(), "challenges");

function challengeDir(id: string): string {
  // guard against traversal
  if (!/^[a-z0-9-]+$/.test(id)) {
    throw new Error(`Invalid challenge id: ${id}`);
  }
  return join(CHALLENGES_ROOT, id);
}

export async function loadChallenge(id: string): Promise<LoadedChallenge> {
  const dir = challengeDir(id);
  const specRaw = await readFile(join(dir, "challenge.json"), "utf8");
  const spec = challengeSpecSchema.parse(JSON.parse(specRaw));
  if (spec.id !== id) {
    throw new Error(`challenge.json id "${spec.id}" != folder "${id}"`);
  }
  const brief = await readFile(join(dir, "brief.md"), "utf8");
  const scaffold = await readFile(join(dir, "scaffold", spec.entry), "utf8");
  return { spec, brief, scaffold, dir };
}

/** Read the hidden harness source. SERVER-ONLY. Never return to the client. */
export async function loadEvalSource(id: string): Promise<string> {
  const dir = challengeDir(id);
  return readFile(join(dir, "eval.ts"), "utf8");
}

/** Read the reference solution source. SERVER-ONLY (tests / smoke checks). */
export async function loadReferenceSource(id: string): Promise<string> {
  const dir = challengeDir(id);
  return readFile(join(dir, "reference", "solution.ts"), "utf8");
}
