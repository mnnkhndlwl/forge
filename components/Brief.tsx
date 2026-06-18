import ReactMarkdown from "react-markdown";

// Renders the challenge brief.md. Plain, readable typography — no plugin chrome.
export function Brief({ markdown }: { markdown: string }) {
  return (
    <div className="brief space-y-3 text-sm leading-relaxed text-forge-text">
      <ReactMarkdown
        components={{
          h1: (p) => <h1 className="text-xl font-semibold" {...p} />,
          h2: (p) => (
            <h2 className="mt-5 text-base font-semibold text-forge-text" {...p} />
          ),
          p: (p) => <p className="text-forge-text/90" {...p} />,
          a: (p) => <a className="text-forge-accent underline" {...p} />,
          ul: (p) => <ul className="list-disc space-y-1 pl-5" {...p} />,
          ol: (p) => <ol className="list-decimal space-y-1 pl-5" {...p} />,
          strong: (p) => <strong className="font-semibold text-forge-text" {...p} />,
          code: (p) => (
            <code
              className="rounded bg-forge-bg px-1 py-0.5 font-mono text-[12px] text-forge-accent"
              {...p}
            />
          ),
          pre: (p) => (
            <pre
              className="overflow-x-auto rounded-md border border-forge-border bg-forge-bg p-3 font-mono text-[12px]"
              {...p}
            />
          ),
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
