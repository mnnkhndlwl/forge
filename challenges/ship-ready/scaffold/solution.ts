declare const forge: {
  llm(opts: {
    prompt: string;
    system?: string;
    maxTokens?: number;
  }): Promise<{ text: string; tokens: number }>;
  log(...args: unknown[]): void;
};

interface Metrics {
  latencyMs: number;
  tokensUsed: number;
  errorCount: number;
}

export async function instrumentAgent(
  agent: (prompt: string) => Promise<string>
): Promise<(prompt: string) => Promise<string>> {
  // TODO: Return a wrapped version of the agent that:
  //   1. Logs the input and output
  //   2. Measures latency
  //   3. Catches and logs errors
  //   4. Tracks metrics
  
  return agent; // placeholder: return unwrapped
}
