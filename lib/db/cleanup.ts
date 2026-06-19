import "dotenv/config";
import { db } from "./client";
import { progress, attempts, nodes, challenges, acts } from "./schema";
import { sql } from "drizzle-orm";

async function cleanup() {
  console.log("Cleaning up existing seed data...");

  // Delete in order to respect foreign key constraints
  await db.delete(progress);
  await db.delete(attempts);
  await db.delete(nodes);
  await db.delete(challenges);
  await db.delete(acts);

  console.log("✓ Cleanup complete");
}

cleanup().catch(console.error);
