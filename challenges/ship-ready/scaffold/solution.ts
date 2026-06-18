// Ship Ready — your build surface.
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
 * Add production-grade logging, metrics, and error handling to an agent.
 */
export async function solve(input: string): Promise<unknown> {
  // TODO: implement me
  return null;
}
