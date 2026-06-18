// Central registry of challenge ids so seed, loader, and routes agree.
export const CHALLENGE_IDS = {
  // Act 1: First Contact
  structuredExtractor: "structured-extractor",
  jsonMode: "json-mode",

  // Act 2: The Index
  embeddingBasics: "embedding-basics",
  ragBuilder: "rag-builder",

  // Act 3: Hands
  toolUse: "tool-use",
  mcpServer: "mcp-server",

  // Act 4: Awakening
  agentLoop: "agent-loop",
  clawCore: "claw-core",

  // Act 5: Prod War
  evalGate: "eval-gate",
  costControl: "cost-control",

  // Act 6: Frontier
  multiAgent: "multi-agent",
  shipReady: "ship-ready",
} as const;

export type ChallengeId = (typeof CHALLENGE_IDS)[keyof typeof CHALLENGE_IDS];
