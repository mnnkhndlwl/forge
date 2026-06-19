import "dotenv/config";
import { db } from "./client";
import { acts, nodes, challenges } from "./schema";
import { CHALLENGE_IDS } from "@/lib/challenges/ids";

// ---------------------------------------------------------------------------
// Seed: All 6 acts with their challenges, properly gated.
//
// DECISION: per-user `progress` rows are NOT seeded here. They bootstrap
// lazily on first dashboard load — the first node of each act starts
// "unlocked", and children are gated by their prereq. See lib/progress.ts.
// ---------------------------------------------------------------------------

const ACTS = [
  {
    id: "act-1-first-contact",
    order: 1,
    slug: "first-contact",
    title: "First Contact",
    summary:
      "LLM mental model, structured outputs, prompt engineering. You make first contact with the model.",
  },
  {
    id: "act-2-the-index",
    order: 2,
    slug: "the-index",
    title: "The Index",
    summary:
      "Embeddings, vector databases, RAG. Build search from primitives.",
  },
  {
    id: "act-3-hands",
    order: 3,
    slug: "hands",
    title: "Hands",
    summary:
      "Tool use and building your own MCP server. Give agents hands.",
  },
  {
    id: "act-4-awakening",
    order: 4,
    slug: "awakening",
    title: "Awakening",
    summary:
      "The agent loop: ReAct, plan/act/observe. Build Claw's core.",
  },
  {
    id: "act-5-prod-war",
    order: 5,
    slug: "prod-war",
    title: "Prod War",
    summary:
      "Evals, observability, guardrails, cost control. Ship agents to prod.",
  },
  {
    id: "act-6-frontier",
    order: 6,
    slug: "frontier",
    title: "Frontier",
    summary:
      "Multi-agent, fine-tune vs RAG, interview prep. The cutting edge.",
  },
];

const NODE_SPECS = [
  // Act 1
  { actIdx: 0, order: 1, slug: "the-extractor", title: "The Extractor", kind: "challenge", challengeId: CHALLENGE_IDS.structuredExtractor, prereq: null },
  { actIdx: 0, order: 2, slug: "json-mode", title: "JSON Mode", kind: "lesson", challengeId: CHALLENGE_IDS.jsonMode, prereq: 0 },

  // Act 2 (gated behind Act 1)
  { actIdx: 1, order: 1, slug: "embedding-basics", title: "Embedding Basics", kind: "challenge", challengeId: CHALLENGE_IDS.embeddingBasics, prereq: 1 },
  { actIdx: 1, order: 2, slug: "rag-builder", title: "RAG Builder", kind: "challenge", challengeId: CHALLENGE_IDS.ragBuilder, prereq: 2 },

  // Act 3 (gated behind Act 2)
  { actIdx: 2, order: 1, slug: "tool-use", title: "Tool Use", kind: "challenge", challengeId: CHALLENGE_IDS.toolUse, prereq: 3 },
  { actIdx: 2, order: 2, slug: "mcp-server", title: "MCP Server", kind: "challenge", challengeId: CHALLENGE_IDS.mcpServer, prereq: 4 },

  // Act 4 (gated behind Act 3)
  { actIdx: 3, order: 1, slug: "agent-loop", title: "Agent Loop", kind: "challenge", challengeId: CHALLENGE_IDS.agentLoop, prereq: 5 },
  { actIdx: 3, order: 2, slug: "claw-core", title: "Claw Core", kind: "challenge", challengeId: CHALLENGE_IDS.clawCore, prereq: 6 },

  // Act 5 (gated behind Act 4)
  { actIdx: 4, order: 1, slug: "eval-gate", title: "Eval Gate", kind: "challenge", challengeId: CHALLENGE_IDS.evalGate, prereq: 7 },
  { actIdx: 4, order: 2, slug: "cost-control", title: "Cost Control", kind: "challenge", challengeId: CHALLENGE_IDS.costControl, prereq: 8 },

  // Act 6 (gated behind Act 5)
  { actIdx: 5, order: 1, slug: "multi-agent", title: "Multi-Agent", kind: "challenge", challengeId: CHALLENGE_IDS.multiAgent, prereq: 9 },
  { actIdx: 5, order: 2, slug: "ship-ready", title: "Ship Ready", kind: "challenge", challengeId: CHALLENGE_IDS.shipReady, prereq: 10 },
];

async function main() {
  console.log("Seeding FORGE (all 6 acts)…");

  // Insert acts
  await db.insert(acts).values(ACTS).onConflictDoNothing();

  // Build nodes with gating
  let nodeIdx = 0;
  const nodeIds: string[] = [];
  for (const spec of NODE_SPECS) {
    const act = ACTS[spec.actIdx]!;
    const nodeId = `node-${act.slug}-${spec.slug}`;
    nodeIds.push(nodeId);

    const prereqId =
      spec.prereq !== null ? nodeIds[spec.prereq] : null;

    await db
      .insert(nodes)
      .values({
        id: nodeId,
        actId: act.id,
        order: spec.order,
        slug: spec.slug,
        title: spec.title,
        kind: spec.kind as "lesson" | "challenge",
        prereqNodeId: prereqId,
      })
      .onConflictDoNothing();

    nodeIdx++;
  }

  // Insert challenges
  const challengeSpecs = [
    // Act 1
    {
      id: CHALLENGE_IDS.structuredExtractor,
      nodeId: nodeIds[0],
      briefPath: "challenges/structured-extractor/brief.md",
      scaffoldPath: "challenges/structured-extractor/scaffold",
      evalPath: "challenges/structured-extractor/eval.ts",
      budget: { maxTokens: 1500, maxLatencyMs: 8000 },
      passBar: 80,
    },
    {
      id: CHALLENGE_IDS.jsonMode,
      nodeId: nodeIds[1],
      briefPath: "challenges/json-mode/brief.md",
      scaffoldPath: "challenges/json-mode/scaffold",
      evalPath: "challenges/json-mode/eval.ts",
      budget: { maxTokens: 1200, maxLatencyMs: 6000 },
      passBar: 75,
    },
    // Act 2
    {
      id: CHALLENGE_IDS.embeddingBasics,
      nodeId: nodeIds[2],
      briefPath: "challenges/embedding-basics/brief.md",
      scaffoldPath: "challenges/embedding-basics/scaffold",
      evalPath: "challenges/embedding-basics/eval.ts",
      budget: { maxTokens: 2000, maxLatencyMs: 10000 },
      passBar: 75,
    },
    {
      id: CHALLENGE_IDS.ragBuilder,
      nodeId: nodeIds[3],
      briefPath: "challenges/rag-builder/brief.md",
      scaffoldPath: "challenges/rag-builder/scaffold",
      evalPath: "challenges/rag-builder/eval.ts",
      budget: { maxTokens: 3000, maxLatencyMs: 12000 },
      passBar: 70,
    },
    // Act 3
    {
      id: CHALLENGE_IDS.toolUse,
      nodeId: nodeIds[4],
      briefPath: "challenges/tool-use/brief.md",
      scaffoldPath: "challenges/tool-use/scaffold",
      evalPath: "challenges/tool-use/eval.ts",
      budget: { maxTokens: 1800, maxLatencyMs: 9000 },
      passBar: 75,
    },
    {
      id: CHALLENGE_IDS.mcpServer,
      nodeId: nodeIds[5],
      briefPath: "challenges/mcp-server/brief.md",
      scaffoldPath: "challenges/mcp-server/scaffold",
      evalPath: "challenges/mcp-server/eval.ts",
      budget: { maxTokens: 2500, maxLatencyMs: 11000 },
      passBar: 70,
    },
    // Act 4
    {
      id: CHALLENGE_IDS.agentLoop,
      nodeId: nodeIds[6],
      briefPath: "challenges/agent-loop/brief.md",
      scaffoldPath: "challenges/agent-loop/scaffold",
      evalPath: "challenges/agent-loop/eval.ts",
      budget: { maxTokens: 2200, maxLatencyMs: 10000 },
      passBar: 75,
    },
    {
      id: CHALLENGE_IDS.clawCore,
      nodeId: nodeIds[7],
      briefPath: "challenges/claw-core/brief.md",
      scaffoldPath: "challenges/claw-core/scaffold",
      evalPath: "challenges/claw-core/eval.ts",
      budget: { maxTokens: 4000, maxLatencyMs: 15000 },
      passBar: 70,
    },
    // Act 5
    {
      id: CHALLENGE_IDS.evalGate,
      nodeId: nodeIds[8],
      briefPath: "challenges/eval-gate/brief.md",
      scaffoldPath: "challenges/eval-gate/scaffold",
      evalPath: "challenges/eval-gate/eval.ts",
      budget: { maxTokens: 2000, maxLatencyMs: 10000 },
      passBar: 75,
    },
    {
      id: CHALLENGE_IDS.costControl,
      nodeId: nodeIds[9],
      briefPath: "challenges/cost-control/brief.md",
      scaffoldPath: "challenges/cost-control/scaffold",
      evalPath: "challenges/cost-control/eval.ts",
      budget: { maxTokens: 1500, maxLatencyMs: 8000 },
      passBar: 75,
    },
    // Act 6
    {
      id: CHALLENGE_IDS.multiAgent,
      nodeId: nodeIds[10],
      briefPath: "challenges/multi-agent/brief.md",
      scaffoldPath: "challenges/multi-agent/scaffold",
      evalPath: "challenges/multi-agent/eval.ts",
      budget: { maxTokens: 3500, maxLatencyMs: 14000 },
      passBar: 70,
    },
    {
      id: CHALLENGE_IDS.shipReady,
      nodeId: nodeIds[11],
      briefPath: "challenges/ship-ready/brief.md",
      scaffoldPath: "challenges/ship-ready/scaffold",
      evalPath: "challenges/ship-ready/eval.ts",
      budget: { maxTokens: 2500, maxLatencyMs: 12000 },
      passBar: 70,
    },
  ];

  for (const spec of challengeSpecs) {
    await db
      .insert(challenges)
      .values({
        id: spec.id,
        nodeId: spec.nodeId!,
        briefPath: spec.briefPath,
        scaffoldPath: spec.scaffoldPath,
        evalPath: spec.evalPath,
        budgetMaxTokens: spec.budget.maxTokens,
        budgetMaxLatencyMs: spec.budget.maxLatencyMs,
        passBar: spec.passBar,
      })
      .onConflictDoNothing();
  }

  console.log("Seed complete (6 acts, 12 challenges).");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
