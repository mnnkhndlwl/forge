// Agent Loop — your build surface.
//
// A metered LLM runtime is injected as \`forge\`.

declare const forge: {
  llm(opts: {
    prompt: string;
    system?: string;
    maxTokens?: number;
  }): Promise<{ text: string; tokens: number }>;
  log(...args: unknown[]): void;
};

/**
 * Build a plan/act/observe loop where the model decides its next move.
 */
export async function solve(input: string): Promise<unknown> {
  // TODO: implement me
  return null;
}
