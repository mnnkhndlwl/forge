import "dotenv/config";
import { db } from "./client";
import { acts, nodes, challenges } from "./schema";
import { CHALLENGE_IDS } from "@/lib/challenges/ids";

// ---------------------------------------------------------------------------
// Seed: Act 1 "First Contact" with the Extractor challenge node, plus a
// placeholder locked node so unlocking is visible after a pass.
//
// DECISION: per-user `progress` rows are NOT seeded here (users don't exist at
// seed time). They are bootstrapped lazily on first dashboard load — the act's
// first node is "unlocked", the rest "locked". See lib/progress.ts.
// ---------------------------------------------------------------------------

const ACT_ID = "act-first-contact";
const EXTRACTOR_NODE_ID = "node-structured-extractor";
const NEXT_NODE_ID = "node-json-mode"; // placeholder, locked behind the extractor

async function main() {
  console.log("Seeding FORGE…");

  await db
    .insert(acts)
    .values({
      id: ACT_ID,
      order: 1,
      slug: "first-contact",
      title: "First Contact",
      summary:
        "LLM mental model, structured outputs, prompt engineering. You make first contact with the model.",
    })
    .onConflictDoNothing();

  await db
    .insert(nodes)
    .values([
      {
        id: EXTRACTOR_NODE_ID,
        actId: ACT_ID,
        order: 1,
        slug: "the-extractor",
        title: "The Extractor",
        kind: "challenge",
        prereqNodeId: null,
      },
      {
        id: NEXT_NODE_ID,
        actId: ACT_ID,
        order: 2,
        slug: "json-mode",
        title: "JSON Mode",
        kind: "lesson",
        prereqNodeId: EXTRACTOR_NODE_ID,
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(challenges)
    .values({
      id: CHALLENGE_IDS.structuredExtractor,
      nodeId: EXTRACTOR_NODE_ID,
      briefPath: "challenges/structured-extractor/brief.md",
      scaffoldPath: "challenges/structured-extractor/scaffold",
      evalPath: "challenges/structured-extractor/eval.ts",
      budgetMaxTokens: 1500,
      budgetMaxLatencyMs: 8000,
      passBar: 80,
    })
    .onConflictDoNothing();

  console.log("Seed complete.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
