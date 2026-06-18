// Embedding Basics — your build surface.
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
 * Implement a function that embeds documents and computes relevance scores.
 */
export async function solve(input: string): Promise<unknown> {
  // TODO: implement me
  return null;
}
