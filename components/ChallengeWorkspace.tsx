"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Editor } from "./Editor";
import { Brief } from "./Brief";
import { ResultPanel } from "./ResultPanel";
import type { AttemptResultJson } from "@/lib/eval/types";

interface Props {
  challengeId: string;
  title: string;
  brief: string;
  scaffold: string;
  budget: { maxTokens: number; maxLatencyMs: number };
  passBar: number;
  initialCode: string;
  initialResult: AttemptResultJson | null;
}

export function ChallengeWorkspace({
  challengeId,
  title,
  brief,
  scaffold,
  budget,
  passBar,
  initialCode,
  initialResult,
}: Props) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode);
  const [result, setResult] = useState<AttemptResultJson | null>(initialResult);
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const [xpAwarded, setXpAwarded] = useState(0);
  const [running, setRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function runEval() {
    setRunning(true);
    setErrorMsg(null);
    setUnlocked([]);
    setXpAwarded(0);
    try {
      const res = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId, code }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error ?? "Run failed");
        setRunning(false);
        return;
      }
      const data = json.attempt.resultJson as AttemptResultJson;
      setResult(data);
      setUnlocked(json.unlocked ?? []);
      setXpAwarded(json.xpAwarded ?? 0);
      // refresh server components (dashboard skill tree / xp) in the background
      startTransition(() => router.refresh());
    } catch (e) {
      setErrorMsg((e as Error).message);
    } finally {
      setRunning(false);
    }
  }

  function reset() {
    setCode(scaffold);
  }

  return (
    <div className="flex h-screen flex-col">
      {/* top bar */}
      <header className="flex items-center justify-between border-b border-forge-border px-5 py-3">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="font-mono text-xs text-forge-muted hover:text-forge-text"
          >
            ← FORGE
          </Link>
          <span className="text-forge-border">/</span>
          <h1 className="text-sm font-semibold">{title}</h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="font-mono text-xs text-forge-muted">
            budget {budget.maxTokens} tok · {budget.maxLatencyMs} ms · bar{" "}
            {passBar}
          </span>
          <button
            onClick={reset}
            className="rounded-md border border-forge-border px-3 py-1.5 text-xs text-forge-muted hover:text-forge-text"
            disabled={running}
          >
            Reset
          </button>
          <button
            onClick={runEval}
            disabled={running}
            className="rounded-md border border-forge-accent bg-forge-accent/10 px-4 py-1.5 text-xs font-semibold text-forge-accent hover:bg-forge-accent/20 disabled:opacity-50"
          >
            {running ? "Running…" : "Run Eval"}
          </button>
        </div>
      </header>

      {errorMsg && (
        <div className="border-b border-forge-fail/40 bg-forge-fail/10 px-5 py-2 text-xs text-forge-fail">
          {errorMsg}
        </div>
      )}

      {/* 3-pane: brief | editor | result */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)_minmax(0,26rem)]">
        <aside className="hidden overflow-y-auto border-r border-forge-border bg-forge-panel/40 p-5 lg:block">
          <Brief markdown={brief} />
        </aside>

        <section className="min-h-0 border-r border-forge-border">
          <Editor value={code} onChange={setCode} readOnly={running} />
        </section>

        <section className="min-h-0 overflow-hidden bg-forge-panel/40">
          <ResultPanel
            data={result}
            unlocked={unlocked}
            xpAwarded={xpAwarded}
            running={running}
          />
        </section>
      </div>
    </div>
  );
}
