// Cost Control — your build surface.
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
 * Refactor an agent loop to stay within strict token/latency budgets.
 */
export async function solve(input: string): Promise<unknown> {
  // TODO: implement me
  return null;
}
