"use client";

import type { AttemptResultJson } from "@/lib/eval/types";

function Meter({
  label,
  used,
  max,
  unit,
  over,
}: {
  label: string;
  used: number;
  max: number;
  unit: string;
  over: boolean;
}) {
  const pct = Math.min(100, Math.round((used / max) * 100));
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-forge-muted">{label}</span>
        <span
          className={`font-mono ${over ? "text-forge-fail" : "text-forge-text"}`}
        >
          {Math.round(used)}/{max} {unit}
          {over ? " · OVER" : ""}
        </span>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-forge-bg">
        <div
          className={`h-full ${over ? "bg-forge-fail" : "bg-forge-accent"}`}
          style={{ width: `${over ? 100 : pct}%` }}
        />
      </div>
    </div>
  );
}

export function ResultPanel({
  data,
  unlocked = [],
  xpAwarded = 0,
  running = false,
}: {
  data: AttemptResultJson | null;
  unlocked?: string[];
  xpAwarded?: number;
  running?: boolean;
}) {
  if (running) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-forge-muted">
        <span className="animate-pulse">Running eval in the sandbox…</span>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex h-full items-center justify-center px-6 text-center text-sm text-forge-muted">
        Write your <code className="mx-1 font-mono text-forge-accent">extract</code>{" "}
        function, then Run Eval to see per-case results and budget usage.
      </div>
    );
  }

  const { result, grade, budget, passBar, mocked, error } = data;
  const passed = grade.status === "passed";

  return (
    <div className="space-y-5 overflow-y-auto p-4">
      {/* header: status + score */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span
            className={`rounded px-2 py-1 font-mono text-xs font-semibold ${
              passed
                ? "bg-forge-pass/15 text-forge-pass"
                : "bg-forge-fail/15 text-forge-fail"
            }`}
          >
            {passed ? "PASSED" : "FAILED"}
          </span>
          <span className="text-sm text-forge-muted">
            score{" "}
            <span className="font-mono text-forge-text">{result.score}</span>/100
            <span className="text-forge-muted"> · bar {passBar}</span>
          </span>
        </div>
        {xpAwarded > 0 && (
          <span className="font-mono text-xs text-forge-pass">
            +{xpAwarded} XP
          </span>
        )}
      </div>

      {mocked && (
        <div className="rounded border border-forge-warn/40 bg-forge-warn/10 px-3 py-2 text-xs text-forge-warn">
          Dev mode: offline heuristic model (no ANTHROPIC_API_KEY). Token counts
          are estimated.
        </div>
      )}

      {unlocked.length > 0 && (
        <div className="rounded border border-forge-pass/40 bg-forge-pass/10 px-3 py-2 text-xs text-forge-pass">
          🔓 Unlocked: {unlocked.join(", ")}
        </div>
      )}

      {/* budget meters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Meter
          label="Tokens"
          used={result.tokensUsed}
          max={budget.maxTokens}
          unit="tok"
          over={grade.overBudgetTokens}
        />
        <Meter
          label="Latency"
          used={result.latencyMs}
          max={budget.maxLatencyMs}
          unit="ms"
          over={grade.overBudgetLatency}
        />
      </div>

      {/* reasons (esp. over-budget messaging) */}
      <ul className="space-y-1 text-xs">
        {grade.reasons.map((r, i) => (
          <li
            key={i}
            className={
              r.startsWith("Passed")
                ? "text-forge-pass"
                : "text-forge-warn"
            }
          >
            • {r}
          </li>
        ))}
      </ul>

      {error && (
        <div className="rounded border border-forge-fail/40 bg-forge-fail/10 px-3 py-2 font-mono text-xs text-forge-fail">
          {error.kind}: {error.message}
        </div>
      )}

      {/* per-case results */}
      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-forge-muted">
          Cases
        </h3>
        <ul className="space-y-2">
          {result.cases.map((c) => (
            <li
              key={c.name}
              className="rounded border border-forge-border bg-forge-bg/40 p-2.5"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`font-mono text-[11px] ${
                    c.passed ? "text-forge-pass" : "text-forge-fail"
                  }`}
                >
                  {c.passed ? "✓ PASS" : "✗ FAIL"}
                </span>
                <span className="text-xs font-medium">{c.name}</span>
                <span className="ml-auto font-mono text-[10px] text-forge-muted">
                  w{c.weight}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-forge-muted">
                {c.detail}
              </p>
            </li>
          ))}
        </ul>
      </div>

      {/* judge feedback */}
      <div>
        <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-forge-muted">
          Judge
        </h3>
        <p className="rounded border border-forge-border bg-forge-bg/40 p-2.5 text-xs italic text-forge-text/90">
          {result.judgeFeedback}
        </p>
      </div>
    </div>
  );
}
