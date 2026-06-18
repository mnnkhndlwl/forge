// RAG Builder — your build surface.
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
 * Create a RAG pipeline that retrieves relevant documents and feeds them to the model.
 */
export async function solve(input: string): Promise<unknown> {
  // TODO: implement me
  return null;
}
