declare const forge: {
  llm(opts: {
    prompt: string;
    system?: string;
    maxTokens?: number;
  }): Promise<{ text: string; tokens: number }>;
  log(...args: unknown[]): void;
};

interface AgentState {
  problem: string;
  history: Array<{ thought: string; action: string; result: string }>;
  done: boolean;
}

export async function solve(problem: string): Promise<string> {
  const state: AgentState = {
    problem,
    history: [],
    done: false,
  };

  // TODO: Implement the ReAct loop (max 5 iterations)
  // Each iteration:
  //   1. Ask the model to think and decide on an action (search/calculate/think)
  //   2. Parse the action
  //   3. Simulate it (stub implementation)
  //   4. Add to history
  //   5. Check if done
  
  return "Agent loop not implemented";
}
