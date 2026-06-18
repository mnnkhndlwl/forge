// Tool Use — your build surface.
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
 * Build a tool-use loop where the model decides when and how to call functions.
 */
export async function solve(input: string): Promise<unknown> {
  // TODO: implement me
  return null;
}
