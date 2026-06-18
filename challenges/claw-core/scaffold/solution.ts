declare const forge: {
  llm(opts: {
    prompt: string;
    system?: string;
    maxTokens?: number;
  }): Promise<{ text: string; tokens: number }>;
  log(...args: unknown[]): void;
};

export async function clawFix(
  code: string,
  testOutput: string
): Promise<string> {
  // TODO: Analyze the test failure and propose a fix
  // Steps:
  //   1. Ask the model to explain the failure
  //   2. Ask it to propose a fix to the code
  //   3. Return the fixed code (wrapped in code blocks)
  
  return code; // placeholder
}
