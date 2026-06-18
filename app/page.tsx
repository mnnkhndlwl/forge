import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6">
      <p className="font-mono text-xs uppercase tracking-widest text-forge-accent">
        FORGE
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">
        Get hired as an AI engineer.
      </h1>
      <p className="mt-4 max-w-prose text-forge-muted">
        You&apos;re a working full-stack dev. FORGE drops you into a simulated AI
        company and makes you ship agents that survive a hidden eval suite — on a
        token and latency budget. No videos. You build, you get graded, you climb.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/dashboard"
          className="rounded-md border border-forge-border bg-forge-panel px-4 py-2 text-sm font-medium hover:border-forge-accent"
        >
          Enter →
        </Link>
      </div>
    </main>
  );
}
