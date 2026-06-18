import { notFound, redirect } from "next/navigation";
import { currentUserId } from "@/lib/auth";
import { loadChallenge } from "@/lib/challenges/loader";
import { isNodeUnlockedForChallenge } from "@/lib/progress";
import { latestAttempt } from "@/lib/attempts";
import { ChallengeWorkspace } from "@/components/ChallengeWorkspace";

export default async function ChallengePage({
  params,
}: {
  params: { id: string };
}) {
  const userId = await currentUserId();
  if (!userId) redirect("/signin");

  let loaded;
  try {
    loaded = await loadChallenge(params.id);
  } catch {
    notFound();
  }
  const { spec, brief, scaffold } = loaded;

  const unlocked = await isNodeUnlockedForChallenge(userId, params.id);
  if (!unlocked) redirect("/dashboard");

  // resume the learner's last submission if they have one
  const last = await latestAttempt(userId, params.id);
  const initialCode = last?.submittedCode ?? scaffold;
  const initialResult =
    last?.resultJson && last.status !== "running" ? last.resultJson : null;

  return (
    <ChallengeWorkspace
      challengeId={params.id}
      title={spec.title}
      brief={brief}
      scaffold={scaffold}
      budget={spec.budget}
      passBar={spec.passBar}
      initialCode={initialCode}
      initialResult={initialResult}
    />
  );
}
