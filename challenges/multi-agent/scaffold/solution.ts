// Multi-Agent — your build surface.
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
 * Build a coordinator that delegates to specialist agents and synthesizes results.
 */
export async function solve(input: string): Promise<unknown> {
  // TODO: implement me
  return null;
}
