import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { SignOutButton } from "@/components/SignOutButton";
import { getSkillTree } from "@/lib/progress";
import { SkillTree } from "@/components/SkillTree";

export default async function DashboardPage() {
  const user = await currentUser();
  if (!user) redirect("/signin");

  const tree = await getSkillTree(user.id);

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="flex items-center justify-between border-b border-forge-border pb-5">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-forge-accent">
            FORGE
          </p>
          <h1 className="mt-1 text-xl font-semibold">
            Welcome back, {user.name ?? "Builder"}.
          </h1>
        </div>
        <div className="flex items-center gap-4 text-sm text-forge-muted">
          <span className="font-mono">{user.xp} XP</span>
          <SignOutButton />
        </div>
      </header>

      <div className="mt-8 space-y-10">
        {tree.map((act) => (
          <section key={act.id}>
            <div className="mb-4">
              <h2 className="text-lg font-semibold">{act.title}</h2>
              <p className="text-sm text-forge-muted">{act.summary}</p>
            </div>
            <SkillTree nodes={act.nodes} />
          </section>
        ))}
      </div>
    </main>
  );
}
