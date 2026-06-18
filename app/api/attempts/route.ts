import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUserId } from "@/lib/auth";
import { createAndRunAttempt } from "@/lib/attempts";
import { isNodeUnlockedForChallenge } from "@/lib/progress";

// learner code execution can take a few seconds (model calls + sandbox)
export const maxDuration = 60;

const bodySchema = z.object({
  challengeId: z.string().regex(/^[a-z0-9-]+$/),
  code: z.string().min(1).max(50_000),
});

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", detail: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { challengeId, code } = parsed.data;

  // gate: the user must have this challenge's node unlocked
  const unlocked = await isNodeUnlockedForChallenge(userId, challengeId);
  if (!unlocked) {
    return NextResponse.json(
      { error: "This challenge is locked." },
      { status: 403 }
    );
  }

  try {
    const view = await createAndRunAttempt(userId, challengeId, code);
    return NextResponse.json(view, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: "Eval failed to run", detail: (err as Error).message },
      { status: 500 }
    );
  }
}
