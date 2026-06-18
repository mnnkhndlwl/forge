import Link from "next/link";
import type { SkillTreeNode } from "@/lib/progress";

// Minimal vertical-path skill tree (no graph layout yet, per v0 spec).
const STATUS_STYLES: Record<
  SkillTreeNode["status"],
  { dot: string; label: string; labelClass: string }
> = {
  passed: { dot: "bg-forge-pass", label: "Passed", labelClass: "text-forge-pass" },
  unlocked: {
    dot: "bg-forge-accent",
    label: "Available",
    labelClass: "text-forge-accent",
  },
  locked: { dot: "bg-forge-border", label: "Locked", labelClass: "text-forge-muted" },
};

function NodeRow({ node, isLast }: { node: SkillTreeNode; isLast: boolean }) {
  const s = STATUS_STYLES[node.status];
  const isChallenge = node.kind === "challenge" && node.challengeId;
  const interactive = node.status !== "locked" && isChallenge;

  const inner = (
    <div
      className={[
        "flex items-center gap-4 rounded-md border px-4 py-3 transition-colors",
        node.status === "locked"
          ? "border-forge-border/60 bg-transparent opacity-60"
          : "border-forge-border bg-forge-panel",
        interactive ? "hover:border-forge-accent cursor-pointer" : "",
      ].join(" ")}
    >
      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${s.dot}`} />
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{node.title}</span>
          <span className="rounded border border-forge-border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-forge-muted">
            {node.kind}
          </span>
        </div>
      </div>
      <span className={`font-mono text-xs ${s.labelClass}`}>{s.label}</span>
    </div>
  );

  return (
    <li className="relative pl-0">
      {!isLast && (
        <span
          aria-hidden
          className="absolute left-[1.05rem] top-11 h-[calc(100%-1rem)] w-px bg-forge-border"
        />
      )}
      {interactive ? (
        <Link href={`/challenge/${node.challengeId}`} aria-label={node.title}>
          {inner}
        </Link>
      ) : (
        inner
      )}
    </li>
  );
}

export function SkillTree({ nodes }: { nodes: SkillTreeNode[] }) {
  return (
    <ol className="space-y-3">
      {nodes.map((n, i) => (
        <NodeRow key={n.id} node={n} isLast={i === nodes.length - 1} />
      ))}
    </ol>
  );
}
