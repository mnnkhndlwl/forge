// MCP Server — your build surface.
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
 * Create a Model Context Protocol server that exposes tools to an LLM.
 */
export async function solve(input: string): Promise<unknown> {
  // TODO: implement me
  return null;
}
