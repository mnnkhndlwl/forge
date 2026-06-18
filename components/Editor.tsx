"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";

// Monaco is heavy + browser-only; load it client-side with no SSR.
const Monaco = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-forge-muted">
      Loading editor…
    </div>
  ),
});

export function Editor({
  value,
  onChange,
  readOnly = false,
}: {
  value: string;
  onChange: (v: string) => void;
  readOnly?: boolean;
}) {
  const options = useMemo(
    () =>
      ({
        minimap: { enabled: false },
        fontSize: 13,
        fontFamily: "var(--font-mono), ui-monospace, monospace",
        scrollBeyondLastLine: false,
        tabSize: 2,
        readOnly,
        automaticLayout: true,
        padding: { top: 12 },
        smoothScrolling: true,
      }) as const,
    [readOnly]
  );

  return (
    <Monaco
      height="100%"
      defaultLanguage="typescript"
      theme="vs-dark"
      value={value}
      onChange={(v) => onChange(v ?? "")}
      options={options}
    />
  );
}
