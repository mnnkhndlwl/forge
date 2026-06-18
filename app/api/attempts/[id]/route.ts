import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { getAttempt } from "@/lib/attempts";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const attempt = await getAttempt(params.id, userId);
  if (!attempt) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ attempt });
}
